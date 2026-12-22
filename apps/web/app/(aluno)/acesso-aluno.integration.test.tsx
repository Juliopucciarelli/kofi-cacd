import { obterPrisma, semear } from '@kofi/db';
import { NextRequest } from 'next/server';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { proxy } from '../../proxy';
import { entrarComo, usarAmbienteWebDeTeste } from '../../teste/sessao';
import PaginaTelaInicial from './inicio/page';
import LayoutAluno from './layout';

// O layout lê os cabeçalhos da requisição; aqui eles vêm do caso de teste.
const requisicaoAtual = vi.hoisted(() => ({ cabecalhos: new Headers() }));
vi.mock('next/headers', () => ({ headers: async () => requisicaoAtual.cabecalhos }));
// Fora do roteador do Next não há caminho atual; o redirect continua o de verdade.
vi.mock('next/navigation', async (original) => ({ ...(await original<object>()), usePathname: () => '/inicio' }));

function cabecalhosCom(cookie?: string): Headers {
  return new Headers(cookie ? { cookie } : {});
}

/** O que o proxy faz com um GET da página, com os cabeçalhos dados. */
function pedirPagina(caminho: string, cabecalhos: Headers) {
  return proxy(new NextRequest(`http://localhost:3000${caminho}`, { headers: cabecalhos }));
}

/** Renderiza /inicio dentro do layout da área do aluno; devolve o HTML ou o destino do redirect. */
async function renderizarInicio(cabecalhos: Headers): Promise<{ html: string } | { redirect: string }> {
  requisicaoAtual.cabecalhos = cabecalhos;
  try {
    return { html: renderToStaticMarkup(await LayoutAluno({ children: <PaginaTelaInicial /> })) };
  } catch (erro) {
    // O redirect do Next lança um erro com o destino no digest: NEXT_REDIRECT;<tipo>;<url>;<status>;
    const digest = (erro as { digest?: string }).digest ?? '';
    if (!digest.startsWith('NEXT_REDIRECT;')) throw erro;
    return { redirect: digest.split(';')[2] ?? '' };
  }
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
