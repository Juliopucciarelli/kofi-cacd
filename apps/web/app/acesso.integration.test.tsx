import { obterPrisma, semear } from '@kofi/db';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { cabecalhosCom, pedirPagina, renderizarLayout } from '../teste/paginas';
import { entrarComo, usarAmbienteWebDeTeste } from '../teste/sessao';
import PaginaTelaInicial from './(aluno)/inicio/page';
import LayoutAluno from './(aluno)/layout';
import PaginaAdmin from './admin/(painel)/page';
import LayoutAdmin from './admin/(painel)/layout';

// O layout lê os cabeçalhos da requisição; aqui eles vêm do caso de teste.
const requisicaoAtual = vi.hoisted(() => ({ cabecalhos: new Headers(), caminho: '/inicio' }));
vi.mock('next/headers', () => ({ headers: async () => requisicaoAtual.cabecalhos }));
// Fora do roteador do Next não há caminho atual; o redirect continua o de verdade.
vi.mock('next/navigation', async (original) => ({ ...(await original<object>()), usePathname: () => requisicaoAtual.caminho }));

/** Renderiza /inicio dentro do layout da área do aluno; devolve o HTML ou o destino do redirect. */
function renderizarInicio(cabecalhos: Headers) {
  requisicaoAtual.cabecalhos = cabecalhos;
  requisicaoAtual.caminho = '/inicio';
  return renderizarLayout(() => LayoutAluno({ children: <PaginaTelaInicial /> }));
}

/** Renderiza /admin dentro do layout da área do Admin; devolve o HTML ou o destino do redirect. */
function renderizarAdmin(cabecalhos: Headers) {
  requisicaoAtual.cabecalhos = cabecalhos;
  requisicaoAtual.caminho = '/admin';
  return renderizarLayout(() => LayoutAdmin({ children: <PaginaAdmin /> }));
}

/** O proxy redireciona com 307 para o destino dado. */
async function esperarRedirect(caminho: string, cabecalhos: Headers, destino: string) {
  const resposta = await pedirPagina(caminho, cabecalhos);
  expect(resposta.status).toBe(307);
  expect(resposta.headers.get('location')).toBe(`http://localhost:3000${destino}`);
}

// Os limites de login vêm de configuracoes.
beforeAll(async () => {
  await semear(obterPrisma());
});

beforeEach(() => {
  usarAmbienteWebDeTeste();
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('acesso à área do aluno', () => {
  it('CASCA-05 aluno com sessão válida abre /inicio e vê a casca com o título "Tela Inicial" no conteúdo', async () => {
    const { cookie } = await entrarComo('aluno', 'casca05@kofi.test');

    const resposta = await pedirPagina('/inicio', cabecalhosCom(cookie));
    expect(resposta.status).toBe(200);
    expect(resposta.headers.get('location')).toBeNull();

    const resultado = await renderizarInicio(cabecalhosCom(cookie));
    expect(resultado).toHaveProperty('html');
    const html = 'html' in resultado ? resultado.html : '';
    expect(html).toContain('<header');
    expect(html).toMatch(/<main id="conteudo"[^>]*>.*<h1[^>]*>Tela Inicial<\/h1>.*<\/main>/);
  });

  describe('CASCA-18 sem sessão válida, a página do aluno redireciona para / e não renderiza a casca', () => {
    const casos: [string, () => Promise<string | undefined>][] = [
      ['sem cookie', async () => undefined],
      ['cookie forjado', async () => 'better-auth.session_token=forjado.assinatura'],
      [
        'sessão apagada',
        async () => {
          const { cookie, usuarioId } = await entrarComo('aluno', 'casca18-apagada@kofi.test');
          await obterPrisma().sessoes.deleteMany({ where: { usuario_id: usuarioId } });
          return cookie;
        },
      ],
      [
        'usuário com ativo = false',
        async () => {
          const { cookie, usuarioId } = await entrarComo('aluno', 'casca18-inativo@kofi.test');
          await obterPrisma().usuarios.update({ where: { id: usuarioId }, data: { ativo: false } });
          return cookie;
        },
      ],
    ];

    it.each(casos)('CASCA-18 %s', async (_nome, prepararCookie) => {
      const cookie = await prepararCookie();

      const resposta = await pedirPagina('/inicio', cabecalhosCom(cookie));
      expect(resposta.status).toBe(307);
      expect(resposta.headers.get('location')).toBe('http://localhost:3000/');

      expect(await renderizarInicio(cabecalhosCom(cookie))).toEqual({ redirect: '/' });
    });
  });
});

describe('acesso à área do Admin', () => {
  it('CASCA-16 admin com sessão válida abre /admin e vê a casca do Admin com "Painel administrativo" e o aviso de tela pequena acima do conteúdo', async () => {
    const { cookie } = await entrarComo('admin', 'casca16@kofi.test');

    const resposta = await pedirPagina('/admin', cabecalhosCom(cookie));
    expect(resposta.status).toBe(200);
    expect(resposta.headers.get('location')).toBeNull();

    const resultado = await renderizarAdmin(cabecalhosCom(cookie));
    const html = 'html' in resultado ? resultado.html : '';
    expect(html).toMatch(
      /<main id="conteudo"[^>]*>.*<div class="hidden max-xl:block">.*Tela pequena para o Admin.*O painel administrativo foi feito para telas a partir de 1280px\..*<h1[^>]*>Painel administrativo<\/h1>.*<\/main>/,
    );
    // O logo leva à página inicial do Admin, não à do aluno.
    expect(html).toContain('href="/admin"');
    expect(html).not.toContain('href="/inicio"');
  });

  // O destino era "/" na 000b; a ADMAUTH-01 (req-015, aprovada) o trocou pelo login do Admin.
  describe('CASCA-19 ADMAUTH-01 sem sessão válida, /admin redireciona para /admin/entrar', () => {
    const casos: [string, () => Promise<string | undefined>][] = [
      ['sem cookie', async () => undefined],
      ['cookie forjado', async () => 'better-auth.session_token=forjado.assinatura'],
      [
        'admin com ativo = false',
        async () => {
          const { cookie, usuarioId } = await entrarComo('admin', 'casca19-inativo@kofi.test');
          await obterPrisma().usuarios.update({ where: { id: usuarioId }, data: { ativo: false } });
          return cookie;
        },
      ],
    ];

    it.each(casos)('CASCA-19 %s', async (_nome, prepararCookie) => {
      const cookie = await prepararCookie();
      await esperarRedirect('/admin', cabecalhosCom(cookie), '/admin/entrar');
      await esperarRedirect('/admin/questoes', cabecalhosCom(cookie), '/admin/entrar');
      expect(await renderizarAdmin(cabecalhosCom(cookie))).toEqual({ redirect: '/admin/entrar' });
    });
  });

  it('CASCA-20 aluno em /admin vai para /inicio e não recebe nada da casca do Admin', async () => {
    const { cookie } = await entrarComo('aluno', 'casca20@kofi.test');
    await esperarRedirect('/admin', cabecalhosCom(cookie), '/inicio');
    await esperarRedirect('/admin/alunos', cabecalhosCom(cookie), '/inicio');
    expect(await renderizarAdmin(cabecalhosCom(cookie))).toEqual({ redirect: '/inicio' });
  });

  it('CASCA-21 admin numa página do aluno vai para /admin', async () => {
    const { cookie } = await entrarComo('admin', 'casca21@kofi.test');
    await esperarRedirect('/inicio', cabecalhosCom(cookie), '/admin');
    expect(await renderizarInicio(cabecalhosCom(cookie))).toEqual({ redirect: '/admin' });
  });

  it('CASCA-22 papel na URL, num cabeçalho ou noutro cookie não muda o resultado', async () => {
    const aluno = await entrarComo('aluno', 'casca22-aluno@kofi.test');
    const admin = await entrarComo('admin', 'casca22-admin@kofi.test');
    const forjar = (cookie: string) => cabecalhosCom(`${cookie}; papel=admin`, { 'x-papel': 'admin', papel: 'admin' });

    await esperarRedirect('/admin?papel=admin', forjar(aluno.cookie), '/inicio');
    expect(await renderizarAdmin(forjar(aluno.cookie))).toEqual({ redirect: '/inicio' });

    const comoAluno = (cookie: string) => cabecalhosCom(`${cookie}; papel=aluno`, { 'x-papel': 'aluno', papel: 'aluno' });
    await esperarRedirect('/inicio?papel=aluno', comoAluno(admin.cookie), '/admin');
    expect(await renderizarInicio(comoAluno(admin.cookie))).toEqual({ redirect: '/admin' });
  });
});
