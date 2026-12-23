import { CODIGOS_ERRO, type CodigoErro, ErroDominio } from '@kofi/core';
import { RespostaErro } from '@kofi/contracts';
import { consumirLimite, lerConfiguracao } from '@kofi/db';
import { capturarErro } from '@kofi/integracoes';
import type { ZodType } from 'zod';
import { obterSessaoValida } from '../auth/sessao-valida';
import { logger } from '../log';

type Papel = 'aluno' | 'admin';

const LIMITE_CORPO_BYTES = 1024 * 1024;

interface ContextoRota<E> {
  sessao: { usuarioId: string; papel: Papel };
  params: Record<string, string | string[]>;
  entrada: E;
  requestId: string;
  /** Primeiro valor de x-forwarded-for, para a auditoria (ADMAUTH-47). */
  ip: string | null;
}

function ipDe(requisicao: Request): string | null {
  return requisicao.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || null;
}

interface DefinicaoRota<E, S> {
  entrada?: ZodType<E>;
  saida: ZodType<S>;
  executar: (contexto: ContextoRota<E>) => Promise<S>;
}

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

async function lerCorpo(requisicao: Request): Promise<unknown> {
  if (Number(requisicao.headers.get('content-length') ?? 0) > LIMITE_CORPO_BYTES) throw new EntradaInvalida([]);
  const texto = await requisicao.text();
  if (new TextEncoder().encode(texto).length > LIMITE_CORPO_BYTES) throw new EntradaInvalida([]);
  if (texto === '') return undefined;
  try {
    return JSON.parse(texto);
  } catch {
    throw new EntradaInvalida([]);
  }
}

async function lerEntrada<E>(requisicao: Request, schema: ZodType<E> | undefined): Promise<E> {
  if (!schema) return undefined as E;
  const bruta =
    requisicao.method === 'GET' ? Object.fromEntries(new URL(requisicao.url).searchParams) : await lerCorpo(requisicao);
  const resultado = schema.safeParse(bruta);
  // Só o caminho e o código do problema: a mensagem do Zod pode ecoar o valor (BASE-35).
  if (!resultado.success) {
    throw new EntradaInvalida(resultado.error.issues.map((problema) => ({ campo: problema.path.join('.'), problema: problema.code })));
  }
  return resultado.data;
}

/** Ordem: sessão → papel → limite → entrada → serviço → saída. Toda resposta leva x-request-id e uma linha de log (BASE-43). */
function criarRota(papel: Papel) {
  return function rota<E = undefined, S = unknown>(definicao: DefinicaoRota<E, S>) {
    return async (requisicao: Request, contexto: { params: Promise<Record<string, string | string[]>> }): Promise<Response> => {
      const inicio = performance.now();
      const requestId = crypto.randomUUID();
      let usuarioId: string | undefined;

      const responder = async (): Promise<Response> => {
        try {
          const sessao = await obterSessaoValida(requisicao.headers);
          // Sessão ausente, apagada ou de usuário inativo: 401 (BASE-31, BASE-34).
          if (!sessao) return respostaDeErro('nao_autenticado');
          usuarioId = sessao.user.id;
          // O papel vem do banco; aluno e admin têm rotas separadas (BASE-32, BASE-33, N4).
          if (sessao.user.papel !== papel) return respostaDeErro('sem_permissao');
          // 120 requisições por minuto por usuário, contadas no Postgres (BASE-39).
          const limite = await consumirLimite(`api:${sessao.user.id}`, 60, await lerConfiguracao('limite_requisicoes_por_minuto'));
          if (!limite.permitido) {
            const resposta = respostaDeErro('limite_excedido');
            resposta.headers.set('Retry-After', String(limite.retryAfterSeg));
            return resposta;
          }

          const entrada = await lerEntrada(requisicao, definicao.entrada);
          const resultado = await definicao.executar({
            sessao: { usuarioId: sessao.user.id, papel },
            params: await contexto.params,
            entrada,
            requestId,
            ip: ipDe(requisicao),
          });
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

export const rotaAluno = criarRota('aluno');
export const rotaAdmin = criarRota('admin');
