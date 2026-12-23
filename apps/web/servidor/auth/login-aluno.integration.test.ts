import { obterPrisma, semear } from '@kofi/db';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { authDeTeste, pedido } from '../../teste/auth';
import { GOOGLE, loginGoogle } from '../../teste/google';
import { cabecalhosCom, pedirPagina } from '../../teste/paginas';
import { entrarComo, usarAmbienteWebDeTeste } from '../../teste/sessao';

// Os limites de login vêm de configuracoes.
beforeAll(async () => {
  await semear(obterPrisma());
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

const temCookieDeSessao = (resposta: Response) =>
  resposta.headers.getSetCookie().some((linha) => linha.includes('session_token=') && !linha.includes('Max-Age=0'));

describe('login do aluno pelo Google', () => {
  it('AUTH-02 o pedido de login devolve a autorização do Google com os escopos openid email profile e retorno em /api/auth/callback/google', async () => {
    const resposta = await authDeTeste(GOOGLE).handler(
      pedido('/sign-in/social', { corpo: { provider: 'google', callbackURL: '/inicio', errorCallbackURL: '/' } }),
    );
    expect(resposta.status).toBe(200);
    const url = new URL(((await resposta.json()) as { url: string }).url);
    expect(`${url.origin}${url.pathname}`).toBe('https://accounts.google.com/o/oauth2/v2/auth');
    expect(url.searchParams.get('scope')?.split(' ').sort()).toEqual(['email', 'openid', 'profile']);
    expect(url.searchParams.get('redirect_uri')).toBe('http://localhost:3000/api/auth/callback/google');
  });

  it('AUTH-03 um sub novo cria o aluno com o aceite 1.1, a conta Google com o sub, sem licença, e abre /inicio com a sessão', async () => {
    const antes = new Date();
    const resposta = await loginGoogle(
      authDeTeste(GOOGLE),
      { email: 'Nova.Aluna@Kofi.test', sub: 'sub-aluna-03', name: 'Nova Aluna', picture: 'https://lh3.googleusercontent.com/a/foto-03' },
      { callbackURL: '/inicio', errorCallbackURL: '/' },
    );

    expect(resposta.status).toBe(302);
    expect(resposta.headers.get('location')).toBe('/inicio');
    expect(temCookieDeSessao(resposta)).toBe(true);

    const usuario = await obterPrisma().usuarios.findUniqueOrThrow({
      where: { email: 'nova.aluna@kofi.test' },
      include: { contas: true, sessoes: true, assinaturas_assinaturas_usuario_idTousuarios: true },
    });
    expect(usuario).toMatchObject({
      papel: 'aluno',
      nome: 'Nova Aluna',
      email_verificado: true,
      imagem_url: 'https://lh3.googleusercontent.com/a/foto-03',
      termos_versao_aceita: '1.1',
    });
    expect(usuario.termos_aceito_em?.getTime()).toBeGreaterThanOrEqual(antes.getTime() - 1000);
    expect(usuario.termos_aceito_em?.getTime()).toBeLessThanOrEqual(Date.now());
    expect(usuario.contas.map(({ provider_id, account_id }) => ({ provider_id, account_id }))).toEqual([
      { provider_id: 'google', account_id: 'sub-aluna-03' },
    ]);
    expect(usuario.sessoes).toHaveLength(1);
    expect(usuario.assinaturas_assinaturas_usuario_idTousuarios).toEqual([]);
  });

  describe('AUTH-22 cadastro pela metade', () => {
    const FUNCAO = 'teste_auth22_recusa_conta';

    afterEach(async () => {
      await obterPrisma().$executeRawUnsafe(`DROP TRIGGER IF EXISTS ${FUNCAO} ON contas`);
      await obterPrisma().$executeRawUnsafe(`DROP FUNCTION IF EXISTS ${FUNCAO}()`);
    });

    it('AUTH-22 se a gravação da conta Google falha, não sobra usuário, conta nem sessão', async () => {
      // Só a conta deste sub falha, no próprio banco: a gravação do usuário já aconteceu na mesma transação.
      await obterPrisma().$executeRawUnsafe(`
        CREATE FUNCTION ${FUNCAO}() RETURNS trigger LANGUAGE plpgsql AS $$
        BEGIN
          IF NEW.account_id = 'sub-falha-22' THEN RAISE EXCEPTION 'conta recusada no teste'; END IF;
          RETURN NEW;
        END $$`);
      await obterPrisma().$executeRawUnsafe(`CREATE TRIGGER ${FUNCAO} BEFORE INSERT ON contas FOR EACH ROW EXECUTE FUNCTION ${FUNCAO}()`);

      const resposta = await loginGoogle(authDeTeste(GOOGLE), { email: 'falha22@kofi.test', sub: 'sub-falha-22' }, { callbackURL: '/inicio', errorCallbackURL: '/' });

      expect(temCookieDeSessao(resposta)).toBe(false);
      expect(await obterPrisma().usuarios.count({ where: { email: 'falha22@kofi.test' } })).toBe(0);
      expect(await obterPrisma().contas.count({ where: { account_id: 'sub-falha-22' } })).toBe(0);
    });
  });
});

describe('página de entrada com sessão', () => {
  it('AUTH-10 aluno com sessão válida que abre / vai para /inicio', async () => {
    usarAmbienteWebDeTeste();
    const { cookie } = await entrarComo('aluno', 'aluno10@kofi.test');
    const resposta = await pedirPagina('/', cabecalhosCom(cookie));
    expect(resposta.status).toBe(307);
    expect(new URL(resposta.headers.get('location') ?? '').pathname).toBe('/inicio');
  });

  it('AUTH-10 admin com sessão que abre / vai para /admin', async () => {
    usarAmbienteWebDeTeste();
    const { cookie } = await entrarComo('admin', 'admin10@kofi.test');
    const resposta = await pedirPagina('/', cabecalhosCom(cookie));
    expect(new URL(resposta.headers.get('location') ?? '').pathname).toBe('/admin');
  });

  it('AUTH-10 sem sessão, / abre a página de entrada', async () => {
    usarAmbienteWebDeTeste();
    const resposta = await pedirPagina('/', cabecalhosCom());
    expect(resposta.headers.get('location')).toBeNull();
    expect(resposta.headers.get('x-middleware-next')).toBe('1');
  });
});
