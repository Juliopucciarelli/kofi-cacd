import { obterPrisma, semear } from '@kofi/db';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { authDeTeste, cookiesDe, pedido } from '../../teste/auth';
import { criarAdminTeste } from '../../teste/fabricas';

const SENHA = 'senha-forte-do-admin-123';
const GOOGLE = { GOOGLE_CLIENT_ID: 'id-falso.apps.googleusercontent.com', GOOGLE_CLIENT_SECRET: 'segredo-falso' };

// Os limites de login e de API vêm de configuracoes.
beforeAll(async () => {
  await semear(obterPrisma());
});

afterEach(() => {
  vi.restoreAllMocks();
});

function jwtSemAssinatura(dados: Record<string, unknown>): string {
  const parte = (valor: unknown) => Buffer.from(JSON.stringify(valor)).toString('base64url');
  return `${parte({ alg: 'none', typ: 'JWT' })}.${parte(dados)}.`;
}

/**
 * Faz o fluxo Google inteiro, com a troca do código respondida aqui no lugar do Google, sem rede.
 * Começa em /sign-in/social, ou em /link-social quando recebe o cookie de uma sessão.
 */
async function loginGoogle(auth: ReturnType<typeof authDeTeste>, email: string, sessao?: string): Promise<Response> {
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (entrada) => {
    const url = typeof entrada === 'string' ? entrada : entrada instanceof URL ? entrada.href : entrada.url;
    if (!url.startsWith('https://oauth2.googleapis.com/token')) throw new Error(`rede bloqueada no teste: ${url}`);
    const agora = Math.floor(Date.now() / 1000);
    return Response.json({
      access_token: 'token-de-acesso-falso',
      expires_in: 3600,
      token_type: 'Bearer',
      id_token: jwtSemAssinatura({
        iss: 'https://accounts.google.com',
        aud: GOOGLE.GOOGLE_CLIENT_ID,
        sub: `google-${email}`,
        email,
        email_verified: true,
        name: 'Aluno Google',
        iat: agora,
        exp: agora + 3600,
      }),
    });
  });
  const caminho = sessao ? '/link-social' : '/sign-in/social';
  const inicio = await auth.handler(pedido(caminho, { corpo: { provider: 'google', callbackURL: '/' }, cookie: sessao }));
  if (!inicio.ok) return inicio;
  const { url } = (await inicio.json()) as { url: string };
  const estado = new URL(url).searchParams.get('state') ?? '';
  const cookie = [sessao, cookiesDe(inicio)].filter(Boolean).join('; ');
  return auth.handler(pedido(`/callback/google?code=codigo-falso&state=${estado}`, { cookie }));
}

describe('Better Auth', () => {
  it('BASE-18 guarda o hash Argon2id da senha do admin em contas, e usuarios não tem coluna de senha', async () => {
    const { usuarioId } = await criarAdminTeste({ email: 'admin18@kofi.test', senha: SENHA });
    const contas = await obterPrisma().contas.findMany({ where: { usuario_id: usuarioId } });
    expect(contas).toHaveLength(1);
    expect(contas[0]?.provider_id).toBe('credential');
    expect(contas[0]?.password).toMatch(/^\$argon2id\$v=19\$m=65536,t=3,p=4\$/);
    const colunas = await obterPrisma().$queryRaw<{ nome: string }[]>`
      SELECT column_name AS nome FROM information_schema.columns WHERE table_name = 'usuarios' AND column_name ILIKE '%senha%'`;
    expect(colunas).toEqual([]);
  });

  it('BASE-24 login com e-mail e senha corretos cria a sessão e devolve cookie HttpOnly e SameSite=Lax, sem Secure em localhost', async () => {
    const { usuarioId } = await criarAdminTeste({ email: 'admin24@kofi.test', senha: SENHA });
    const resposta = await authDeTeste().handler(pedido('/sign-in/email', { corpo: { email: 'admin24@kofi.test', password: SENHA } }));
    expect(resposta.status).toBe(200);
    const cookie = resposta.headers.getSetCookie().find((linha) => linha.includes('session_token='));
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
    expect(cookie).not.toMatch(/Secure/i);
    expect(await obterPrisma().sessoes.count({ where: { usuario_id: usuarioId } })).toBe(1);
  });

  it('BASE-24 fora de localhost o cookie de sessão sai com Secure', async () => {
    await criarAdminTeste({ email: 'admin24s@kofi.test', senha: SENHA });
    const base = 'https://koficacd.com.br';
    const resposta = await authDeTeste({ BETTER_AUTH_URL: base }).handler(
      pedido('/sign-in/email', { corpo: { email: 'admin24s@kofi.test', password: SENHA }, base }),
    );
    expect(resposta.status).toBe(200);
    expect(resposta.headers.getSetCookie().find((linha) => linha.includes('session_token='))).toMatch(/Secure/i);
  });

  it('BASE-24 senha errada não cria sessão', async () => {
    const { usuarioId } = await criarAdminTeste({ email: 'admin24e@kofi.test', senha: SENHA });
    const resposta = await authDeTeste().handler(pedido('/sign-in/email', { corpo: { email: 'admin24e@kofi.test', password: 'senha-errada-123' } }));
    expect(resposta.status).toBe(401);
    expect(await obterPrisma().sessoes.count({ where: { usuario_id: usuarioId } })).toBe(0);
  });

  it('BASE-25 recusa POST /api/auth/sign-up/email com 400 e não cria usuário', async () => {
    const resposta = await authDeTeste().handler(
      pedido('/sign-up/email', { corpo: { email: 'novo25@kofi.test', password: SENHA, name: 'Novo' } }),
    );
    expect(resposta.status).toBe(400);
    expect(await obterPrisma().usuarios.count({ where: { email: 'novo25@kofi.test' } })).toBe(0);
  });

  it('BASE-26 recusa o login Google com o e-mail de um admin, sem criar conta nem vínculo', async () => {
    const { usuarioId } = await criarAdminTeste({ email: 'admin26@kofi.test', senha: SENHA });
    const usuariosAntes = await obterPrisma().usuarios.count();
    const resposta = await loginGoogle(authDeTeste(GOOGLE), 'admin26@kofi.test');
    expect(resposta.status).toBe(302);
    expect(resposta.headers.get('location')).toContain('account_not_linked');
    expect(resposta.headers.getSetCookie().some((linha) => linha.includes('session_token=') && !linha.includes('Max-Age=0'))).toBe(false);
    expect(await obterPrisma().contas.findMany({ where: { usuario_id: usuarioId }, select: { provider_id: true } })).toEqual([
      { provider_id: 'credential' },
    ]);
    expect(await obterPrisma().usuarios.count()).toBe(usuariosAntes);
  });

  it('BASE-26 recusa o vínculo Google pedido pelo admin logado, e o login Google seguinte não entra na conta admin', async () => {
    const { usuarioId } = await criarAdminTeste({ email: 'admin26v@kofi.test', senha: SENHA });
    const auth = authDeTeste(GOOGLE);
    const login = await auth.handler(pedido('/sign-in/email', { corpo: { email: 'admin26v@kofi.test', password: SENHA } }));
    expect(login.status).toBe(200);

    const vinculo = await loginGoogle(auth, 'admin26v@kofi.test', cookiesDe(login));
    expect(vinculo.status).toBe(302);
    expect(vinculo.headers.get('location')).toContain('unable_to_link_account');
    expect(await obterPrisma().contas.findMany({ where: { usuario_id: usuarioId }, select: { provider_id: true } })).toEqual([
      { provider_id: 'credential' },
    ]);

    const sessoesAntes = await obterPrisma().sessoes.count({ where: { usuario_id: usuarioId } });
    const depois = await loginGoogle(auth, 'admin26v@kofi.test');
    expect(depois.headers.get('location')).toContain('account_not_linked');
    expect(await obterPrisma().sessoes.count({ where: { usuario_id: usuarioId } })).toBe(sessoesAntes);
  });

  it('BASE-27 depois de apagar a linha da sessão, o mesmo cookie recebe 401', async () => {
    const { usuarioId } = await criarAdminTeste({ email: 'admin27@kofi.test', senha: SENHA });
    const auth = authDeTeste();
    const login = await auth.handler(pedido('/sign-in/email', { corpo: { email: 'admin27@kofi.test', password: SENHA } }));
    const cookie = cookiesDe(login);
    expect((await auth.handler(pedido('/list-sessions', { cookie }))).status).toBe(200);
    await obterPrisma().sessoes.deleteMany({ where: { usuario_id: usuarioId } });
    expect((await auth.handler(pedido('/list-sessions', { cookie }))).status).toBe(401);
  });

  it('BASE-28 o usuário criado pelo login Google nasce aluno e não consegue mudar o próprio papel', async () => {
    const auth = authDeTeste(GOOGLE);
    const resposta = await loginGoogle(auth, 'aluno28@kofi.test');
    expect(resposta.status).toBe(302);
    const usuario = await obterPrisma().usuarios.findUniqueOrThrow({ where: { email: 'aluno28@kofi.test' } });
    expect(usuario.papel).toBe('aluno');
    expect(usuario.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);

    const tentativa = await auth.handler(pedido('/update-user', { corpo: { papel: 'admin' }, cookie: cookiesDe(resposta) }));
    expect(tentativa.status).toBeGreaterThanOrEqual(400);
    expect((await obterPrisma().usuarios.findUniqueOrThrow({ where: { id: usuario.id } })).papel).toBe('aluno');
  });

  it('BASE-29 com as chaves do Google, devolve a URL de accounts.google.com com retorno em /api/auth/callback/google', async () => {
    const resposta = await authDeTeste(GOOGLE).handler(pedido('/sign-in/social', { corpo: { provider: 'google', callbackURL: '/' } }));
    expect(resposta.status).toBe(200);
    const url = new URL(((await resposta.json()) as { url: string }).url);
    expect(url.host).toBe('accounts.google.com');
    expect(url.searchParams.get('redirect_uri')).toBe('http://localhost:3000/api/auth/callback/google');
  });

  it('BASE-29 sem as chaves do Google, o provedor google não existe', async () => {
    const resposta = await authDeTeste().handler(pedido('/sign-in/social', { corpo: { provider: 'google', callbackURL: '/' } }));
    expect(resposta.status).toBeGreaterThanOrEqual(400);
  });
});
