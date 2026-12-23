import { obterPrisma, semear } from '@kofi/db';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { sair } from '../../../../cliente/sessao';
import { obterAuth } from '../../../../servidor/auth/auth';
import { responderAuth } from '../../../../servidor/auth/responder-auth';
import { cookiesDe, pedido } from '../../../../teste/auth';
import { criarAdminTeste, criarUsuarioTeste } from '../../../../teste/fabricas';
import { cabecalhosCom, pedirPagina, renderizarLayout } from '../../../../teste/paginas';
import { entrarComo, usarAmbienteWebDeTeste } from '../../../../teste/sessao';
import PaginaEntrar from './page';

const requisicaoAtual = vi.hoisted(() => ({ cabecalhos: new Headers() }));
vi.mock('next/headers', () => ({ headers: async () => requisicaoAtual.cabecalhos }));
vi.mock('next/navigation', async (original) => (await import('../../../../teste/navegacao')).semRoteador(original));

const SENHA = 'senha-forte-do-admin-123';
const CREDENCIAIS_INVALIDAS = { erro: { codigo: 'credenciais_invalidas', mensagem: 'E-mail ou senha incorretos.' } };

function entrar(email: string, senha: string) {
  return responderAuth(pedido('/sign-in/email', { corpo: { email, password: senha } }));
}

function renderizarEntrar(cookie?: string) {
  requisicaoAtual.cabecalhos = cabecalhosCom(cookie);
  return renderizarLayout(() => PaginaEntrar());
}

const sessoesDe = (usuarioId: string) => obterPrisma().sessoes.count({ where: { usuario_id: usuarioId } });

beforeAll(async () => {
  await semear(obterPrisma());
});

beforeEach(() => {
  usarAmbienteWebDeTeste();
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('login do Admin', () => {
  it('ADMAUTH-01 sem sessão, /admin e as páginas abaixo dele vão para /admin/entrar', async () => {
    for (const caminho of ['/admin', '/admin/admins', '/admin/auditoria']) {
      const resposta = await pedirPagina(caminho, cabecalhosCom());
      expect(resposta.status, caminho).toBe(307);
      expect(resposta.headers.get('location'), caminho).toBe('http://localhost:3000/admin/entrar');
    }
  });

  it('ADMAUTH-01 sem sessão, /admin/entrar, /admin/convite/<token> e /admin/redefinir-senha abrem sem redirecionar', async () => {
    for (const caminho of ['/admin/entrar', '/admin/convite/um-token-qualquer', '/admin/redefinir-senha']) {
      const resposta = await pedirPagina(caminho, cabecalhosCom());
      expect(resposta.status, caminho).toBe(200);
      expect(resposta.headers.get('location'), caminho).toBeNull();
    }
  });

  it('ADMAUTH-02 admin ativo com e-mail e senha corretos recebe a sessão, e o cookie abre /admin', async () => {
    const { usuarioId } = await criarAdminTeste({ email: 'admauth02@kofi.test', senha: SENHA });
    const resposta = await entrar('Admauth02@Kofi.test', SENHA);
    expect(resposta.status).toBe(200);
    expect(await sessoesDe(usuarioId)).toBe(1);

    const pagina = await pedirPagina('/admin', cabecalhosCom(cookiesDe(resposta)));
    expect(pagina.status).toBe(200);
    expect(pagina.headers.get('location')).toBeNull();
  });

  describe('ADMAUTH-03 e-mail inexistente, senha errada ou e-mail de aluno recebem a mesma resposta, sem sessão', () => {
    it('ADMAUTH-03 senha errada', async () => {
      const { usuarioId } = await criarAdminTeste({ email: 'admauth03-senha@kofi.test', senha: SENHA });
      const resposta = await entrar('admauth03-senha@kofi.test', 'outra-senha-qualquer-9');
      expect(resposta.status).toBe(401);
      expect(await resposta.json()).toEqual(CREDENCIAIS_INVALIDAS);
      expect(await sessoesDe(usuarioId)).toBe(0);
    });

    it('ADMAUTH-03 e-mail que não existe', async () => {
      const resposta = await entrar('ninguem-admauth03@kofi.test', SENHA);
      expect(resposta.status).toBe(401);
      expect(await resposta.json()).toEqual(CREDENCIAIS_INVALIDAS);
    });

    it('ADMAUTH-03 e-mail de aluno, mesmo com a senha certa da conta', async () => {
      const { usuarioId } = await criarUsuarioTeste({ email: 'admauth03-aluno@kofi.test', senha: SENHA, papel: 'aluno' });
      const resposta = await entrar('admauth03-aluno@kofi.test', SENHA);
      expect(resposta.status).toBe(401);
      expect(await resposta.json()).toEqual(CREDENCIAIS_INVALIDAS);
      expect(await sessoesDe(usuarioId)).toBe(0);
    });
  });

  it('ADMAUTH-06 o login aceito zera tentativas_falhas e grava o último acesso', async () => {
    const { usuarioId } = await criarAdminTeste({ email: 'admauth06@kofi.test', senha: SENHA });
    await obterPrisma().usuarios.update({ where: { id: usuarioId }, data: { tentativas_falhas: 3 } });
    const antes = new Date();

    const resposta = await entrar('admauth06@kofi.test', SENHA);
    expect(resposta.status).toBe(200);

    const usuario = await obterPrisma().usuarios.findUniqueOrThrow({ where: { id: usuarioId } });
    expect(usuario.tentativas_falhas).toBe(0);
    expect(usuario.ultimo_login_em?.getTime()).toBeGreaterThanOrEqual(antes.getTime() - 1000);
    expect(usuario.ultimo_login_em?.getTime()).toBeLessThanOrEqual(Date.now());
  });

  it('ADMAUTH-11 "Sair" do admin apaga a sessão e abre /admin/entrar', async () => {
    const { cookie, usuarioId } = await entrarComo('admin', 'admauth11@kofi.test');
    vi.stubGlobal('fetch', async (caminho: string, init: RequestInit) =>
      obterAuth().handler(pedido(caminho.replace('/api/auth', ''), { metodo: init.method, corpo: {}, cookie })),
    );
    const navegar = vi.fn();

    await sair(navegar, '/admin/entrar');

    expect(navegar.mock.calls).toEqual([['/admin/entrar']]);
    expect(await sessoesDe(usuarioId)).toBe(0);
  });

  it('ADMAUTH-12 admin com sessão válida em /admin/entrar vai para /admin', async () => {
    const { cookie } = await entrarComo('admin', 'admauth12@kofi.test');
    expect(await renderizarEntrar(cookie)).toEqual({ redirect: '/admin' });
  });

  it('ADMAUTH-16 aluno logado em /admin/entrar vai para /inicio', async () => {
    const { cookie } = await entrarComo('aluno', 'admauth16@kofi.test');
    expect(await renderizarEntrar(cookie)).toEqual({ redirect: '/inicio' });
  });

  it('ADMAUTH-27 /admin/entrar?redefinida=1 mostra "Senha redefinida. Entre com a nova senha." acima do formulário', async () => {
    requisicaoAtual.cabecalhos = cabecalhosCom();
    const resultado = await renderizarLayout(() => PaginaEntrar({ searchParams: Promise.resolve({ redefinida: '1' }) }));
    const html = 'html' in resultado ? resultado.html : '';
    expect(html).toContain('Senha redefinida. Entre com a nova senha.');
    expect(html).toContain('<form');
  });

  it('ADMAUTH-12 sem sessão, /admin/entrar mostra o formulário', async () => {
    const resultado = await renderizarEntrar();
    const html = 'html' in resultado ? resultado.html : '';
    expect(html).toContain('Entrar no Admin');
    expect(html).toContain('type="password"');
  });
});
