import { vi } from 'vitest';
import { type authDeTeste, cookiesDe, pedido } from './auth';

/** Chaves falsas do Google: com elas o provedor existe, e nenhuma chamada sai para a rede. */
export const GOOGLE = { GOOGLE_CLIENT_ID: 'id-falso.apps.googleusercontent.com', GOOGLE_CLIENT_SECRET: 'segredo-falso' };

/** O que o ID token do Google traz no caso; `sub` padrão: `google-<email>`. */
export type PerfilGoogle = {
  email: string;
  sub?: string;
  email_verified?: boolean;
  name?: string;
  picture?: string;
};

function jwtSemAssinatura(dados: Record<string, unknown>): string {
  const parte = (valor: unknown) => Buffer.from(JSON.stringify(valor)).toString('base64url');
  return `${parte({ alg: 'none', typ: 'JWT' })}.${parte(dados)}.`;
}

/** Responde a troca do código no lugar do Google, com o perfil dado; qualquer outra URL falha. */
function simularGoogle(perfil: PerfilGoogle): void {
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (entrada) => {
    const url = typeof entrada === 'string' ? entrada : entrada instanceof URL ? entrada.href : entrada.url;
    if (!url.startsWith('https://oauth2.googleapis.com/token')) throw new Error(`rede bloqueada no teste: ${url}`);
    const agora = Math.floor(Date.now() / 1000);
    const { email, sub = `google-${email}`, email_verified = true, ...resto } = perfil;
    const claims = { name: 'Aluno Google', ...resto };
    return Response.json({
      access_token: 'token-de-acesso-falso',
      refresh_token: 'token-de-renovacao-falso',
      expires_in: 3600,
      token_type: 'Bearer',
      id_token: jwtSemAssinatura({ iss: 'https://accounts.google.com', aud: GOOGLE.GOOGLE_CLIENT_ID, sub, email, email_verified, ...claims, iat: agora, exp: agora + 3600 }),
    });
  });
}

/** Como o navegador guarda: o cookie mais novo vence pelo nome, e o apagado (valor vazio) sai. */
function juntarCookies(...listas: (string | undefined)[]): string {
  const porNome = new Map<string, string>();
  for (const par of listas.flatMap((lista) => (lista ? lista.split('; ') : []))) {
    const [nome = '', valor = ''] = par.split(/=(.*)/s);
    if (valor === '') porNome.delete(nome);
    else porNome.set(nome, valor);
  }
  return [...porNome].map(([nome, valor]) => `${nome}=${valor}`).join('; ');
}

/**
 * Faz o fluxo Google inteiro, com a troca do código respondida no lugar do Google, sem rede. Começa em
 * /sign-in/social, ou em /link-social quando recebe o cookie de uma sessão em `sessao`. `cookieDoAparelho`
 * é o cookie que o navegador já tem (uma sessão antiga, por exemplo) e vai junto num login comum.
 * `name: undefined` tira o nome do ID token.
 */
export async function loginGoogle(
  auth: ReturnType<typeof authDeTeste>,
  perfil: PerfilGoogle | string,
  opcoes: { sessao?: string; cookieDoAparelho?: string; callbackURL?: string; errorCallbackURL?: string } = {},
): Promise<Response> {
  simularGoogle(typeof perfil === 'string' ? { email: perfil } : perfil);
  const { sessao, cookieDoAparelho, callbackURL = '/', errorCallbackURL } = opcoes;
  const caminho = sessao ? '/link-social' : '/sign-in/social';
  const corpo = { provider: 'google', callbackURL, ...(errorCallbackURL ? { errorCallbackURL } : {}) };
  const jaNoNavegador = sessao ?? cookieDoAparelho;
  const inicio = await auth.handler(pedido(caminho, { corpo, cookie: jaNoNavegador }));
  if (!inicio.ok) return inicio;
  const { url } = (await inicio.json()) as { url: string };
  const estado = new URL(url).searchParams.get('state') ?? '';
  const cookie = juntarCookies(jaNoNavegador, cookiesDe(inicio));
  return auth.handler(pedido(`/callback/google?code=codigo-falso&state=${estado}`, { cookie }));
}
