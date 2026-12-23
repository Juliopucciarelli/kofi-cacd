import { z } from 'zod';

/** Erro de uma chamada à API. Leva só o código e o status; o texto sai do catálogo (mensagemDoErro). */
export class ErroApi extends Error {
  readonly codigo: string;
  readonly status: number | undefined;

  constructor(codigo: string, status?: number) {
    super(codigo);
    this.name = 'ErroApi';
    this.codigo = codigo;
    this.status = status;
  }
}

// Só o código é lido: a mensagem do servidor nunca chega à interface (N4).
const CorpoErro = z.object({ erro: z.object({ codigo: z.string() }) });

type OpcoesApi<T> = {
  metodo?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  corpo?: unknown;
  esquema: z.ZodType<T>;
  navegar?: (url: string) => void;
};

function lerJson(texto: string): { ok: true; valor: unknown } | { ok: false } {
  if (texto === '') return { ok: true, valor: undefined };
  try {
    return { ok: true, valor: JSON.parse(texto) };
  } catch {
    return { ok: false };
  }
}

/** Sessão perdida no Admin volta ao login do Admin (ADMAUTH-10); no resto, à página inicial com o motivo. */
function destinoSemSessao(): string {
  const caminho = typeof window === 'undefined' ? '' : window.location.pathname;
  return caminho === '/admin' || caminho.startsWith('/admin/') ? '/admin/entrar' : '/?motivo=nao_autenticado';
}

/** Chama a API do próprio app com o cookie da sessão e valida a resposta com o esquema Zod do contrato. */
export async function apiCliente<T>(caminho: string, opcoes: OpcoesApi<T>): Promise<T> {
  if (!caminho.startsWith('/') || caminho.startsWith('//')) {
    throw new TypeError(`apiCliente só chama o próprio app: "${caminho}" não é um caminho como /api/...`);
  }
  const { metodo = 'GET', corpo, esquema, navegar = (url) => window.location.assign(url) } = opcoes;
  const comCorpo = metodo !== 'GET' && corpo !== undefined;

  let resposta: Response;
  try {
    resposta = await fetch(caminho, {
      method: metodo,
      credentials: 'same-origin',
      ...(comCorpo ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) } : {}),
    });
  } catch {
    throw new ErroApi('falha_rede');
  }

  const json = lerJson(await resposta.text());
  if (!resposta.ok) {
    const erro = json.ok ? CorpoErro.safeParse(json.valor) : undefined;
    const codigo = erro?.success ? erro.data.erro.codigo : 'erro_inesperado';
    // Só a sessão perdida tira o usuário da página; um login errado (credenciais_invalidas) fica na tela (ADMAUTH-03).
    if (resposta.status === 401 && codigo === 'nao_autenticado') navegar(destinoSemSessao());
    // Sessão encerrada pelo limite de 2: a página inicial mostra por quê (AUTH-14).
    if (resposta.status === 401 && codigo === 'sessao_outro_dispositivo') navegar('/?motivo=sessao_outro_dispositivo');
    throw new ErroApi(codigo, resposta.status);
  }
  const dados = json.ok ? esquema.safeParse(json.valor) : undefined;
  if (!dados?.success) throw new ErroApi('erro_inesperado', resposta.status);
  return dados.data;
}
