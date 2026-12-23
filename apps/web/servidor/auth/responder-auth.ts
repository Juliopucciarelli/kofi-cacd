import { CODIGOS_ERRO, type CodigoErro } from '@kofi/core';
import type { RespostaErro } from '@kofi/contracts';
import { obterAuth } from './auth';

// Códigos do Better Auth com um equivalente no Kofi. Os demais seguem pelo status.
const CODIGOS_BETTER_AUTH: Record<string, CodigoErro> = {
  INVALID_EMAIL_OR_PASSWORD: 'credenciais_invalidas',
  // Link de redefinição expirado, já usado ou que não existe (ADMAUTH-28).
  INVALID_TOKEN: 'link_invalido',
};

// Senha nova fora de 12 a 128 caracteres: marca o campo `senha` (ADMAUTH-27).
const SENHA_FORA_DO_TAMANHO = new Set(['PASSWORD_TOO_SHORT', 'PASSWORD_TOO_LONG']);

function ehCodigoKofi(codigo: unknown): codigo is CodigoErro {
  return typeof codigo === 'string' && Object.hasOwn(CODIGOS_ERRO, codigo);
}

function codigoPeloStatus(status: number): CodigoErro {
  if (status === 401) return 'nao_autenticado';
  if (status === 403) return 'sem_permissao';
  return status >= 500 ? 'erro_interno' : 'entrada_invalida';
}

/** Código Kofi de um erro do Better Auth: o dos hooks passa como está; o resto é traduzido. */
function codigoDoErro(corpo: unknown, status: number): CodigoErro {
  const codigo = typeof corpo === 'object' && corpo !== null && 'code' in corpo ? corpo.code : undefined;
  if (ehCodigoKofi(codigo)) return codigo;
  if (typeof codigo === 'string' && CODIGOS_BETTER_AUTH[codigo]) return CODIGOS_BETTER_AUTH[codigo];
  return codigoPeloStatus(status);
}

function respostaKofi(codigo: CodigoErro, cabecalhos: HeadersInit = {}, campos?: RespostaErro['erro']['campos']): Response {
  const { status, mensagem } = CODIGOS_ERRO[codigo];
  const corpo: RespostaErro = { erro: { codigo, mensagem, ...(campos ? { campos } : {}) } };
  return Response.json(corpo, { status, headers: cabecalhos });
}

function camposDoErro(corpo: unknown): RespostaErro['erro']['campos'] {
  const codigo = typeof corpo === 'object' && corpo !== null && 'code' in corpo ? corpo.code : undefined;
  return typeof codigo === 'string' && SENHA_FORA_DO_TAMANHO.has(codigo) ? [{ campo: 'senha', problema: 'tamanho' }] : undefined;
}

/**
 * Repassa a requisição ao Better Auth. Todo erro JSON dele sai no corpo de erro do Kofi; a 429 leva
 * a mesma espera em Retry-After e X-Retry-After (BASE-30). Redirecionamentos passam intactos.
 */
export async function responderAuth(requisicao: Request): Promise<Response> {
  const resposta = await obterAuth().handler(requisicao);
  if (resposta.status === 429) {
    const espera = resposta.headers.get('x-retry-after') ?? '60';
    return respostaKofi('limite_excedido', { 'Retry-After': espera, 'X-Retry-After': espera });
  }
  const ehJson = resposta.headers.get('content-type')?.includes('application/json') ?? false;
  if (resposta.status < 400 || !ehJson) return resposta;
  const corpo: unknown = await resposta.json().catch(() => undefined);
  const traduzida = respostaKofi(codigoDoErro(corpo, resposta.status), {}, camposDoErro(corpo));
  // Os cookies que o Better Auth mandou apagar continuam indo ao navegador.
  for (const cookie of resposta.headers.getSetCookie()) traduzida.headers.append('set-cookie', cookie);
  return traduzida;
}
