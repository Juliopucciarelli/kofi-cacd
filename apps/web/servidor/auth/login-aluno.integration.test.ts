import { chaveDoAvisoDeEntrada } from '@kofi/core';
import { obterPrisma, semear } from '@kofi/db';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

// AUTH-08: o caso da falha na leitura do ativo liga `falhar`; os outros usam a consulta de verdade.
const leituraDoAtivo = vi.hoisted(() => ({ falhar: false }));
vi.mock('@kofi/db', async (original) => {
  const real = await original<typeof import('@kofi/db')>();
  return {
    ...real,
    buscarAtivoDoUsuario: async (usuarioId: string) => {
      if (leituraDoAtivo.falhar) throw new Error('banco fora no teste');
      return real.buscarAtivoDoUsuario(usuarioId);
    },
  };
});
import { POST as convidarAdmin } from '../../app/api/v1/admin/convites/route';
import { authDeTeste, cookiesDe, pedido } from '../../teste/auth';
import { GOOGLE, loginGoogle } from '../../teste/google';
import { cabecalhosCom, pedirPagina } from '../../teste/paginas';
import { entrarComo, usarAmbienteWebDeTeste } from '../../teste/sessao';
import { rotaAluno } from '../rotas/rota';
import { responderAuth } from './responder-auth';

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

describe('login seguinte, nome, evento e tokens', () => {
  const VOLTA = { callbackURL: '/inicio', errorCallbackURL: '/' };
  const contaGoogle = (sub: string) => obterPrisma().contas.findFirstOrThrow({ where: { provider_id: 'google', account_id: sub } });

  it('AUTH-05 o mesmo sub entra na mesma conta e atualiza nome, e-mail e foto, sem mudar o aceite nem criar outro usuário', async () => {
    const auth = authDeTeste(GOOGLE);
    await loginGoogle(auth, { email: 'antes05@kofi.test', sub: 'sub-05', name: 'Nome Antigo', picture: 'https://lh3.googleusercontent.com/a/antiga' }, VOLTA);
    const primeiro = await obterPrisma().usuarios.findUniqueOrThrow({ where: { email: 'antes05@kofi.test' } });

    const segundo = await loginGoogle(auth, { email: 'depois05@kofi.test', sub: 'sub-05', name: 'Nome Novo', picture: 'https://lh3.googleusercontent.com/a/nova' }, VOLTA);

    expect(segundo.headers.get('location')).toBe('/inicio');
    expect(temCookieDeSessao(segundo)).toBe(true);
    const depois = await obterPrisma().usuarios.findUniqueOrThrow({ where: { id: primeiro.id } });
    expect(depois).toMatchObject({ nome: 'Nome Novo', email: 'depois05@kofi.test', imagem_url: 'https://lh3.googleusercontent.com/a/nova' });
    expect(depois.termos_versao_aceita).toBe(primeiro.termos_versao_aceita);
    expect(depois.termos_aceito_em?.getTime()).toBe(primeiro.termos_aceito_em?.getTime());
    expect(await obterPrisma().usuarios.count({ where: { email: { in: ['antes05@kofi.test', 'depois05@kofi.test'] } } })).toBe(1);
    expect(await obterPrisma().contas.count({ where: { account_id: 'sub-05' } })).toBe(1);
  });

  it('AUTH-04 a conta criada registra o evento conta_criada com origem google, uma vez só', async () => {
    const auth = authDeTeste(GOOGLE);
    await loginGoogle(auth, { email: 'evento04@kofi.test', sub: 'sub-04' }, VOLTA);
    await loginGoogle(auth, { email: 'evento04@kofi.test', sub: 'sub-04' }, VOLTA);
    const usuario = await obterPrisma().usuarios.findUniqueOrThrow({ where: { email: 'evento04@kofi.test' } });
    const eventos = await obterPrisma().eventos_produto.findMany({ where: { usuario_id: usuario.id } });
    expect(eventos.map(({ nome_evento, metadata_json }) => ({ nome_evento, metadata_json }))).toEqual([{ nome_evento: 'conta_criada', metadata_json: { origem: 'google' } }]);
  });

  it('AUTH-11 sem name no ID token, a conta nasce com o nome igual à parte do e-mail antes do @', async () => {
    await loginGoogle(authDeTeste(GOOGLE), { email: 'sem.nome11@kofi.test', sub: 'sub-11', name: undefined }, VOLTA);
    expect((await obterPrisma().usuarios.findUniqueOrThrow({ where: { email: 'sem.nome11@kofi.test' } })).nome).toBe('sem.nome11');
  });

  it('AUTH-11 sem name num login seguinte, o nome continua o da parte do e-mail, nunca vazio', async () => {
    const auth = authDeTeste(GOOGLE);
    await loginGoogle(auth, { email: 'volta11@kofi.test', sub: 'sub-11b', name: 'Com Nome' }, VOLTA);
    await loginGoogle(auth, { email: 'volta11@kofi.test', sub: 'sub-11b', name: undefined }, VOLTA);
    expect((await obterPrisma().usuarios.findUniqueOrThrow({ where: { email: 'volta11@kofi.test' } })).nome).toBe('volta11');
  });

  it('AUTH-21 os tokens do Google não são gravados, nem no cadastro nem no login seguinte, e não saem na resposta', async () => {
    const auth = authDeTeste(GOOGLE);
    const cadastro = await loginGoogle(auth, { email: 'tokens21@kofi.test', sub: 'sub-21' }, VOLTA);
    expect(await contaGoogle('sub-21')).toMatchObject({ access_token: null, refresh_token: null, id_token: null });

    const seguinte = await loginGoogle(auth, { email: 'tokens21@kofi.test', sub: 'sub-21' }, VOLTA);
    expect(await contaGoogle('sub-21')).toMatchObject({ access_token: null, refresh_token: null, id_token: null });

    for (const resposta of [cadastro, seguinte]) {
      const texto = JSON.stringify([...resposta.headers.entries()]) + (await resposta.text());
      expect(texto).not.toContain('token-de-acesso-falso');
      expect(texto).not.toContain('token-de-renovacao-falso');
    }
  });
});

describe('recusas na volta para /', () => {
  const VOLTA = { callbackURL: '/inicio', errorCallbackURL: '/' };
  const voltouCom = (resposta: Response) => {
    const destino = new URL(resposta.headers.get('location') ?? '', 'http://localhost:3000');
    return { caminho: destino.pathname, erro: destino.searchParams.get('error') };
  };
  const sessoesDe = (email: string) => obterPrisma().sessoes.count({ where: { usuarios: { email } } });

  /** Voltou para `/` com um código que mostra o aviso geral (o de AUTH-07), sem cookie de sessão. */
  function esperarAvisoGeralSemSessao(resposta: Response): void {
    const { caminho, erro } = voltouCom(resposta);
    expect(caminho).toBe('/');
    expect(chaveDoAvisoDeEntrada({ error: erro })).toBe('login_falhou');
    expect(temCookieDeSessao(resposta)).toBe(false);
  }

  /** Um aluno que já entrou uma vez pelo Google, com as sessões apagadas: o próximo login é o "seguinte". */
  async function alunoSemSessao(email: string, sub: string): Promise<ReturnType<typeof authDeTeste>> {
    const auth = authDeTeste(GOOGLE);
    await loginGoogle(auth, { email, sub }, VOLTA);
    await obterPrisma().sessoes.deleteMany({ where: { usuarios: { email } } });
    return auth;
  }

  /** O visitante volta do Google com `?error=` no lugar do código, como no "Cancelar". */
  async function voltarDoGoogleCom(auth: ReturnType<typeof authDeTeste>, erro: string): Promise<Response> {
    const inicio = await auth.handler(pedido('/sign-in/social', { corpo: { provider: 'google', ...VOLTA } }));
    const estado = new URL(((await inicio.json()) as { url: string }).url).searchParams.get('state') ?? '';
    return auth.handler(pedido(`/callback/google?error=${erro}&state=${estado}`, { cookie: cookiesDe(inicio) }));
  }

  it('AUTH-06 e-mail não verificado no Google não cria usuário, conta nem sessão e volta para / com o código do e-mail', async () => {
    const resposta = await loginGoogle(authDeTeste(GOOGLE), { email: 'naoverificado06@kofi.test', sub: 'sub-06', email_verified: false }, VOLTA);

    expect(voltouCom(resposta)).toEqual({ caminho: '/', erro: 'email_nao_verificado' });
    expect(temCookieDeSessao(resposta)).toBe(false);
    expect(await obterPrisma().usuarios.count({ where: { email: 'naoverificado06@kofi.test' } })).toBe(0);
    expect(await obterPrisma().contas.count({ where: { account_id: 'sub-06' } })).toBe(0);
  });

  it('AUTH-06 aluno que já existe e volta com o e-mail não verificado não ganha sessão', async () => {
    const auth = await alunoSemSessao('voltou06@kofi.test', 'sub-06b');

    const resposta = await loginGoogle(auth, { email: 'voltou06@kofi.test', sub: 'sub-06b', email_verified: false }, VOLTA);

    expect(voltouCom(resposta)).toEqual({ caminho: '/', erro: 'email_nao_verificado' });
    expect(temCookieDeSessao(resposta)).toBe(false);
    expect(await sessoesDe('voltou06@kofi.test')).toBe(0);
  });

  it('AUTH-07 e-mail do Google que já é de um admin não cria sessão nem vínculo e volta para / com o aviso geral', async () => {
    const admin = await obterPrisma().usuarios.create({ data: { email: 'admin07@kofi.test', nome: 'Admin 07', papel: 'admin' } });

    const resposta = await loginGoogle(authDeTeste(GOOGLE), { email: 'admin07@kofi.test', sub: 'sub-07' }, VOLTA);

    esperarAvisoGeralSemSessao(resposta);
    expect(await obterPrisma().contas.count({ where: { usuario_id: admin.id } })).toBe(0);
    expect(await sessoesDe('admin07@kofi.test')).toBe(0);
  });

  it('AUTH-07 aluno cujo e-mail no Google mudou para o de outro usuário não entra nem troca de e-mail', async () => {
    await obterPrisma().usuarios.create({ data: { email: 'outro07@kofi.test', nome: 'Outro 07', papel: 'admin' } });
    const auth = await alunoSemSessao('aluno07@kofi.test', 'sub-07b');

    const resposta = await loginGoogle(auth, { email: 'outro07@kofi.test', sub: 'sub-07b' }, VOLTA);

    expect(voltouCom(resposta)).toEqual({ caminho: '/', erro: 'login_falhou' });
    expect(temCookieDeSessao(resposta)).toBe(false);
    expect(await obterPrisma().usuarios.count({ where: { email: 'aluno07@kofi.test' } })).toBe(1);
    expect(await sessoesDe('aluno07@kofi.test')).toBe(0);
    expect(await sessoesDe('outro07@kofi.test')).toBe(0);
  });

  it('AUTH-08 aluno desativado não ganha sessão e volta para / com o código da conta desativada', async () => {
    const auth = await alunoSemSessao('desativado08@kofi.test', 'sub-08');
    await obterPrisma().usuarios.update({ where: { email: 'desativado08@kofi.test' }, data: { ativo: false } });

    const resposta = await loginGoogle(auth, { email: 'desativado08@kofi.test', sub: 'sub-08' }, VOLTA);

    expect(voltouCom(resposta)).toEqual({ caminho: '/', erro: 'conta_desativada' });
    expect(temCookieDeSessao(resposta)).toBe(false);
    expect(await sessoesDe('desativado08@kofi.test')).toBe(0);
  });

  it('AUTH-08 se a leitura do ativo falha, o login volta para / com o aviso geral, sem 500 e sem sessão', async () => {
    const auth = await alunoSemSessao('falhaativo08@kofi.test', 'sub-08b');
    leituraDoAtivo.falhar = true;

    const resposta = await loginGoogle(auth, { email: 'falhaativo08@kofi.test', sub: 'sub-08b' }, VOLTA).finally(() => {
      leituraDoAtivo.falhar = false;
    });

    expect(resposta.status).toBe(302);
    expect(voltouCom(resposta)).toEqual({ caminho: '/', erro: 'login_falhou' });
    expect(await sessoesDe('falhaativo08@kofi.test')).toBe(0);
  });

  it('AUTH-09 cancelar no Google volta para / com um código que mostra o aviso geral, sem criar usuário nem sessão', async () => {
    const antes = await obterPrisma().usuarios.count();
    const resposta = await voltarDoGoogleCom(authDeTeste(GOOGLE), 'access_denied');

    esperarAvisoGeralSemSessao(resposta);
    expect(await obterPrisma().usuarios.count()).toBe(antes);
  });

  it('AUTH-09 volta do Google sem state válido também cai em /, e não na página de erro do Better Auth', async () => {
    const resposta = await authDeTeste(GOOGLE).handler(pedido('/callback/google?code=codigo-falso&state=inexistente'));

    esperarAvisoGeralSemSessao(resposta);
  });
});

describe('sessão de 30 dias e Sair', () => {
  const DIA = 24 * 3600 * 1000;
  const VOLTA = { callbackURL: '/inicio', errorCallbackURL: '/' };
  const rotaDeAluno = rotaAluno({ saida: z.object({ ok: z.boolean() }), executar: async () => ({ ok: true }) });
  const chamarRotaAluno = (cookie: string) =>
    rotaDeAluno(new Request('http://localhost:3000/api/v1/teste', { headers: { cookie } }), { params: Promise.resolve({}) });

  async function alunoLogado(email: string) {
    const login = await loginGoogle(authDeTeste(GOOGLE), { email, sub: `sub-${email}` }, VOLTA);
    const sessao = await obterPrisma().sessoes.findFirstOrThrow({ where: { usuarios: { email } }, orderBy: { created_at: 'desc' } });
    return { cookie: cookiesDe(login), sessao };
  }

  it('AUTH-12 o login cria a sessão com 30 dias de validade', async () => {
    const antes = Date.now();
    const { sessao } = await alunoLogado('trinta12@kofi.test');
    expect(sessao.expires_at.getTime()).toBeGreaterThanOrEqual(antes + 30 * DIA - 1000);
    expect(sessao.expires_at.getTime()).toBeLessThanOrEqual(Date.now() + 30 * DIA);
  });

  it('AUTH-12 usar a plataforma 10 dias depois do login não estende o prazo', async () => {
    usarAmbienteWebDeTeste();
    const { cookie, sessao } = await alunoLogado('uso12@kofi.test');
    // Dez dias depois do login, faltam 20: o padrão do Better Auth renovaria para mais 30 aqui.
    const prazo = new Date(Date.now() + 20 * DIA);
    await obterPrisma().sessoes.update({ where: { id: sessao.id }, data: { expires_at: prazo, created_at: new Date(Date.now() - 10 * DIA) } });

    expect((await chamarRotaAluno(cookie)).status).toBe(200);
    const pagina = await pedirPagina('/inicio', cabecalhosCom(cookie));
    expect(pagina.headers.get('location')).toBeNull();

    const depois = await obterPrisma().sessoes.findUniqueOrThrow({ where: { id: sessao.id } });
    expect(depois.expires_at.getTime()).toBe(prazo.getTime());
  });

  it('AUTH-13 passados os 30 dias, a API responde 401 e as páginas mandam para /', async () => {
    usarAmbienteWebDeTeste();
    const { cookie, sessao } = await alunoLogado('vencida13@kofi.test');
    await obterPrisma().sessoes.update({ where: { id: sessao.id }, data: { expires_at: new Date(Date.now() - 1000) } });

    const api = await chamarRotaAluno(cookie);
    expect(api.status).toBe(401);
    expect(await api.json()).toEqual({ erro: { codigo: 'nao_autenticado', mensagem: 'Entre na sua conta para continuar.' } });

    const pagina = await pedirPagina('/inicio', cabecalhosCom(cookie));
    expect(new URL(pagina.headers.get('location') ?? '').pathname).toBe('/');
  });

  it('AUTH-17 Sair apaga só a sessão daquele aparelho', async () => {
    usarAmbienteWebDeTeste();
    const primeiro = await alunoLogado('sair17@kofi.test');
    const segundo = await alunoLogado('sair17@kofi.test');

    const resposta = await responderAuth(pedido('/sign-out', { corpo: {}, cookie: primeiro.cookie }));

    expect(resposta.status).toBe(200);
    const restantes = await obterPrisma().sessoes.findMany({ where: { usuarios: { email: 'sair17@kofi.test' } }, select: { id: true } });
    expect(restantes).toEqual([{ id: segundo.sessao.id }]);
    expect((await chamarRotaAluno(segundo.cookie)).status).toBe(200);
  });
});

describe('aluno do Google e o Admin', () => {
  it('AUTH-18 o aluno criado pelo login Google abre /admin e vai para /inicio, e a API do Admin responde 403', async () => {
    usarAmbienteWebDeTeste();
    const login = await loginGoogle(authDeTeste(GOOGLE), { email: 'aluno18@kofi.test', sub: 'sub-18' }, { callbackURL: '/inicio', errorCallbackURL: '/' });
    const cookie = cookiesDe(login);

    const pagina = await pedirPagina('/admin', cabecalhosCom(cookie));
    expect(new URL(pagina.headers.get('location') ?? '').pathname).toBe('/inicio');

    const api = await convidarAdmin(
      new Request('http://localhost:3000/api/v1/admin/convites', {
        method: 'POST',
        headers: { cookie, 'content-type': 'application/json' },
        body: JSON.stringify({ email: 'alvo18@kofi.test' }),
      }),
      { params: Promise.resolve({}) },
    );
    expect(api.status).toBe(403);
    expect(await obterPrisma().convites_admin.count({ where: { email: 'alvo18@kofi.test' } })).toBe(0);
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
