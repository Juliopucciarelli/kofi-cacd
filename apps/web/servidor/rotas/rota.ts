import { CODIGOS_ERRO, type CodigoErro, ErroDominio } from '@kofi/core';
import { RespostaErro } from '@kofi/contracts';
import { consumirLimite, lerConfiguracao } from '@kofi/db';
import { capturarErro } from '@kofi/integracoes';
import type { ZodType } from 'zod';
import { lerSessao } from '../auth/sessao-valida';
import { ipDaRequisicao } from '../ip';
import { logger } from '../log';

type Papel = 'aluno' | 'admin';

const LIMITE_CORPO_BYTES = 1024 * 1024;

interface ContextoBase<E> {
  params: Record<string, string | string[]>;
  entrada: E;
  requestId: string;
  /** Primeiro valor de x-forwarded-for, para a auditoria (ADMAUTH-47) e o limite da rota pública. */
  ip: string | null;
}

type ContextoComSessao = { sessao: { usuarioId: string; papel: Papel } };

interface DefinicaoRota<E, S, X> {
  entrada?: ZodType<E>;
  /** Tamanho máximo do corpo; 1 MB quando não vem. A importação da árvore recebe CSV de até 25 MB (ARVORE-15). */
  limiteCorpoBytes?: number;
  saida: ZodType<S>;
  executar: (contexto: ContextoBase<E> & X) => Promise<S>;
}

/** Resultado do passo "quem chama": recusa já pronta, ou o contexto extra e a chave do limite por minuto. */
type Identificacao<X> =
  | { recusa: Response; usuarioId?: string }
  | { recusa?: undefined; usuarioId?: string; extra: X; chaveLimite: string; maximo: () => Promise<number> };

type Identificar<X> = (requisicao: Request, ip: string | null) => Promise<Identificacao<X>>;

/** Sessão válida com o papel da rota; o papel vem do banco (BASE-31 a BASE-34, N4). 120 por minuto por usuário (BASE-39). */
function porPapel(papel: Papel): Identificar<ContextoComSessao> {
  return async (requisicao) => {
    const leitura = await lerSessao(requisicao.headers);
    // A sessão encerrada pelo limite diz por quê; o apiCliente leva o aluno a `/` com o aviso (AUTH-14).
    if (leitura.tipo === 'nenhuma') return { recusa: respostaDeErro(leitura.motivo ?? 'nao_autenticado') };
    const { sessao } = leitura;
    const usuarioId = sessao.user.id;
    if (sessao.user.papel !== papel) return { recusa: respostaDeErro('sem_permissao'), usuarioId };
    return {
      usuarioId,
      extra: { sessao: { usuarioId, papel } },
      chaveLimite: `api:${usuarioId}`,
      maximo: () => lerConfiguracao('limite_requisicoes_por_minuto'),
    };
  };
}

/** Sem sessão: o limite é por IP, o mesmo do login (AD-012). */
const publica: Identificar<object> = async (_requisicao, ip) => ({
  extra: {},
  chaveLimite: `publica:${ip ?? 'sem-ip'}`,
  maximo: () => lerConfiguracao('limite_login_por_minuto'),
});

type Campos = NonNullable<RespostaErro['erro']['campos']>;

class EntradaInvalida extends Error {
  constructor(readonly campos: Campos) {
    super('entrada inválida');
  }
}

type Recusa = Pick<RespostaErro['erro'], 'motivo' | 'ponto'>;

function respostaDeErro(codigo: CodigoErro, campos?: Campos, recusa: Recusa = {}): Response {
  const { status, mensagem } = CODIGOS_ERRO[codigo];
  const corpo: RespostaErro = { erro: { codigo, mensagem, ...(campos ? { campos } : {}), ...recusa } };
  return Response.json(corpo, { status });
}

// Do sem_acesso saem só o motivo e o ponto; nenhuma outra chave dos detalhes chega ao navegador (ACESSO-38).
const ESQUEMA_RECUSA = RespostaErro.shape.erro.pick({ motivo: true, ponto: true });

function recusaDe(erro: ErroDominio): Recusa {
  if (erro.codigo !== 'sem_acesso') return {};
  const { motivo, ponto } = erro.detalhes ?? {};
  return ESQUEMA_RECUSA.parse({ motivo, ponto });
}

async function lerCorpo(requisicao: Request, limite: number): Promise<unknown> {
  if (Number(requisicao.headers.get('content-length') ?? 0) > limite) throw new EntradaInvalida([]);
  const texto = await requisicao.text();
  if (new TextEncoder().encode(texto).length > limite) throw new EntradaInvalida([]);
  if (texto === '') return undefined;
  try {
    return JSON.parse(texto);
  } catch {
    throw new EntradaInvalida([]);
  }
}

async function lerEntrada<E>(requisicao: Request, schema: ZodType<E> | undefined, limite: number): Promise<E> {
  if (!schema) return undefined as E;
  const bruta =
    requisicao.method === 'GET' ? Object.fromEntries(new URL(requisicao.url).searchParams) : await lerCorpo(requisicao, limite);
  const resultado = schema.safeParse(bruta);
  // Só o caminho e o código do problema: a mensagem do Zod pode ecoar o valor (BASE-35).
  if (!resultado.success) {
    throw new EntradaInvalida(resultado.error.issues.map((problema) => ({ campo: problema.path.join('.'), problema: problema.code })));
  }
  return resultado.data;
}

/** Ordem: quem chama (sessão e papel, ou IP) → limite → entrada → serviço → saída. Toda resposta leva x-request-id e uma linha de log (BASE-43). */
function criarRota<X>(identificar: Identificar<X>) {
  return function rota<E = undefined, S = unknown>(definicao: DefinicaoRota<E, S, X>) {
    return async (requisicao: Request, contexto: { params: Promise<Record<string, string | string[]>> }): Promise<Response> => {
      const inicio = performance.now();
      const requestId = crypto.randomUUID();
      const ip = ipDaRequisicao(requisicao.headers);
      let usuarioId: string | undefined;

      const responder = async (): Promise<Response> => {
        try {
          const quem = await identificar(requisicao, ip);
          usuarioId = quem.usuarioId;
          if (quem.recusa) return quem.recusa;
          // Limite por minuto, contado no Postgres (BASE-39, AD-012).
          const limite = await consumirLimite(quem.chaveLimite, 60, await quem.maximo());
          if (!limite.permitido) {
            const resposta = respostaDeErro('limite_excedido');
            resposta.headers.set('Retry-After', String(limite.retryAfterSeg));
            return resposta;
          }

          const entrada = await lerEntrada(requisicao, definicao.entrada, definicao.limiteCorpoBytes ?? LIMITE_CORPO_BYTES);
          const resultado = await definicao.executar({ ...quem.extra, params: await contexto.params, entrada, requestId, ip });
          // O schema de saída tira o que ele não declara (BASE-36, N11).
          return Response.json(definicao.saida.parse(resultado));
        } catch (erro) {
          if (erro instanceof EntradaInvalida) return respostaDeErro('entrada_invalida', erro.campos);
          if (erro instanceof ErroDominio) return respostaDeErro(erro.codigo, undefined, recusaDe(erro));
          capturarErro(erro, { requestId, rota: new URL(requisicao.url).pathname });
          return respostaDeErro('erro_interno');
        }
      };

      const resposta = await responder();
      resposta.headers.set('x-request-id', requestId);
      logger.info(
        {
          requestId,
          rota: new URL(requisicao.url).pathname,
          metodo: requisicao.method,
          status: resposta.status,
          duracaoMs: Math.round(performance.now() - inicio),
          usuarioId,
        },
        'requisição',
      );
      return resposta;
    };
  };
}

export const rotaAluno = criarRota(porPapel('aluno'));
export const rotaAdmin = criarRota(porPapel('admin'));
/** Rota sem sessão, com o mesmo pipeline e limite por IP (AD-012). Hoje só o aceite do convite usa. */
export const rotaPublica = criarRota(publica);
