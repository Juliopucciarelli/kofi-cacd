import { criarAuth } from '../servidor/auth/auth';
import { ambienteWebDeTeste } from './ambiente-de-teste';

const BASE_URL = 'http://localhost:3000';

/** Auth do teste: o ambiente falso, com os ajustes do caso. */
export function authDeTeste(ajustes: Partial<Record<string, string>> = {}) {
  return criarAuth({
    ...ambienteWebDeTeste,
    NODE_ENV: 'test',
    SENTRY_DSN: undefined,
    GOOGLE_CLIENT_ID: undefined,
    GOOGLE_CLIENT_SECRET: undefined,
    ADMIN_EMAIL: undefined,
    ADMIN_SENHA: undefined,
    ADMIN_NOME: undefined,
    RESEND_API_KEY: undefined,
    EMAIL_REMETENTE: undefined,
    ...ajustes,
  });
}

/** Requisição ao handler do Better Auth, com corpo JSON e cookies opcionais. */
export function pedido(
  caminho: string,
  opcoes: { metodo?: string; corpo?: unknown; cookie?: string; base?: string; ip?: string } = {},
): Request {
  const base = opcoes.base ?? BASE_URL;
  // Um IP por requisição, salvo quando o teste fixa um: o limite de login conta por IP (BASE-30).
  const ip = opcoes.ip ?? `10.${Array.from(crypto.getRandomValues(new Uint8Array(3))).join('.')}`;
  const cabecalhos: Record<string, string> = { origin: base, 'x-forwarded-for': ip };
  if (opcoes.corpo !== undefined) cabecalhos['content-type'] = 'application/json';
  if (opcoes.cookie) cabecalhos.cookie = opcoes.cookie;
  return new Request(`${base}/api/auth${caminho}`, {
    method: opcoes.metodo ?? (opcoes.corpo === undefined ? 'GET' : 'POST'),
    headers: cabecalhos,
    ...(opcoes.corpo === undefined ? {} : { body: JSON.stringify(opcoes.corpo) }),
  });
}

/** Junta os Set-Cookie de uma resposta num cabeçalho Cookie. */
export function cookiesDe(resposta: Response): string {
  return resposta.headers
    .getSetCookie()
    .map((linha) => linha.split(';')[0])
    .join('; ');
}
