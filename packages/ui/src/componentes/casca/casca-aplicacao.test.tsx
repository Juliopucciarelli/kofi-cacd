// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { House, ListChecks, NotebookPen, Search } from 'lucide-react';
import { existsSync } from 'node:fs';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { desfazerLargura, simularLargura } from '../../../../../ferramentas/teste/largura-da-tela';
import { prepararRadixNoJsdom } from '../../../../../ferramentas/teste/radix-jsdom';
import { CascaAplicacao, type ItemNavegacao, itemAtivo, type UsuarioCasca } from './casca-aplicacao';

const caminhoAtual = vi.hoisted(() => ({ valor: '/inicio' }));
vi.mock('next/navigation', () => ({ usePathname: () => caminhoAtual.valor }));

beforeAll(prepararRadixNoJsdom);

afterEach(() => {
  cleanup();
  desfazerLargura();
});

const USUARIO: UsuarioCasca = { nome: 'Ana Souza', email: 'ana@kofi.test' };

const ITENS: ItemNavegacao[] = [
  { chave: 'inicio', rotulo: 'Tela Inicial', rota: '/inicio', icone: House },
  { chave: 'questoes', rotulo: 'Questões', rota: '/questoes', icone: ListChecks },
  { chave: 'caderno', rotulo: 'Meu Caderno', rota: '/caderno', icone: NotebookPen, gratis: true },
];

function renderizar(caminho: string, itens = ITENS, { usuario = USUARIO, aoSair = async () => {} } = {}) {
  caminhoAtual.valor = caminho;
  render(
    <CascaAplicacao variante="aluno" itens={itens} recursosTopo={[{ chave: 'busca', rotulo: 'Buscar', icone: Search }]} usuario={usuario} aoSair={aoSair}>
      <h1>Conteúdo</h1>
    </CascaAplicacao>,
  );
  // Pelo seletor: no celular simulado a barra lateral fica fora da árvore acessível.
  return within(document.querySelector<HTMLElement>('nav[aria-label="Menu principal"]') as HTMLElement);
}

describe('CascaAplicacao', () => {
  it('CASCA-10 itemAtivo escolhe o item da rota ou de um caminho abaixo dela', () => {
    expect(itemAtivo('/inicio', ITENS)).toBe('inicio');
    expect(itemAtivo('/questoes', ITENS)).toBe('questoes');
    expect(itemAtivo('/questoes/123/comentarios', ITENS)).toBe('questoes');
    expect(itemAtivo('/questoes-antigas', ITENS)).toBeUndefined();
    expect(itemAtivo('/perfil', ITENS)).toBeUndefined();
  });

  it('CASCA-10 só o item do caminho atual leva aria-current="page"', () => {
    const menu = renderizar('/questoes/123');
    const atuais = menu.getAllByRole('link').filter((link) => link.getAttribute('aria-current') === 'page');
    expect(atuais).toHaveLength(1);
    expect(atuais[0]?.textContent).toBe('Questões');
  });

  it('CASCA-10 fora das rotas do menu nenhum item leva aria-current', () => {
    const menu = renderizar('/perfil');
    expect(menu.getAllByRole('link').filter((link) => link.hasAttribute('aria-current'))).toEqual([]);
  });

  it('CASCA-09 o selo "Grátis" aparece ao lado do item marcado como grátis, e só nele', () => {
    const menu = renderizar('/inicio');
    expect(within(menu.getByRole('link', { name: /Meu Caderno/ })).getByText('Grátis')).toBeTruthy();
    expect(within(menu.getByRole('link', { name: /Tela Inicial/ })).queryByText('Grátis')).toBeNull();
    expect(within(menu.getByRole('link', { name: /Questões/ })).queryByText('Grátis')).toBeNull();
  });

  it('CASCA-50 a barra tem o logo claro, escondido no escuro, e o escuro, só no escuro e sem texto alternativo', () => {
    renderizar('/inicio');
    const [claro, escuro] = [...document.querySelectorAll('header a img')];
    expect([claro?.getAttribute('alt'), claro?.getAttribute('src'), claro?.getAttribute('class')]).toEqual([
      'Kofi Concursos',
      expect.stringContaining('kofi-concursos-horizontal.png'),
      expect.stringContaining('dark:hidden'),
    ]);
    expect([escuro?.getAttribute('alt'), escuro?.getAttribute('src'), escuro?.getAttribute('class')?.split(' ')]).toEqual([
      '',
      expect.stringContaining('kofi-concursos-horizontal_dark.png'),
      expect.arrayContaining(['hidden', 'dark:block', 'h-8']),
    ]);
    expect(existsSync('apps/web/public/marca/kofi-concursos-horizontal_dark.png')).toBe(true);
  });

  it('CASCA-12 o botão "Menu da conta" mostra o nome do usuário', () => {
    renderizar('/inicio');
    expect(screen.getByRole('button', { name: 'Menu da conta' }).textContent).toBe('Ana Souza');
  });

  it.each([[''], ['   '], [null]])('CASCA-12 com nome %j o botão "Menu da conta" mostra o e-mail', (nome) => {
    renderizar('/inicio', ITENS, { usuario: { nome, email: 'ana@kofi.test' } });
    expect(screen.getByRole('button', { name: 'Menu da conta' }).textContent).toBe('ana@kofi.test');
  });

  it('CASCA-11 "Sair" no menu da conta chama aoSair uma vez', async () => {
    const aoSair = vi.fn(async () => {});
    const usuario = userEvent.setup();
    renderizar('/inicio', ITENS, { aoSair });
    await usuario.click(screen.getByRole('button', { name: 'Menu da conta' }));
    expect(within(screen.getByRole('menu')).getByText('Ana Souza')).toBeTruthy();
    await usuario.click(screen.getByRole('menuitem', { name: 'Sair' }));
    expect(aoSair).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('menu')).toBeNull();
  });

  describe('abaixo de 768px', () => {
    /** Abre o painel pelo botão "Abrir menu" e devolve o painel. */
    async function abrirPainel(usuario: ReturnType<typeof userEvent.setup>) {
      await usuario.click(screen.getByRole('button', { name: 'Abrir menu' }));
      return screen.getByRole('dialog', { name: 'Menu principal' });
    }

    it('CASCA-13 "Abrir menu" mostra o painel com os mesmos itens visíveis do menu lateral', async () => {
      simularLargura('celular');
      const usuario = userEvent.setup();
      renderizar('/questoes');
      expect(screen.queryByRole('navigation', { name: 'Menu principal' })).toBeNull();
      const painel = await abrirPainel(usuario);
      const links = within(painel).getAllByRole('link');
      expect(links.map((link) => [link.textContent?.replace('Grátis', ''), link.getAttribute('href')])).toEqual(ITENS.map(({ rotulo, rota }) => [rotulo, rota]));
      expect(links.filter((link) => link.getAttribute('aria-current') === 'page').map((link) => link.textContent)).toEqual(['Questões']);
    });

    it('CASCA-13 "Fechar menu" fecha o painel', async () => {
      simularLargura('celular');
      const usuario = userEvent.setup();
      renderizar('/inicio');
      const painel = await abrirPainel(usuario);
      await usuario.click(within(painel).getByRole('button', { name: 'Fechar menu' }));
      expect(screen.queryByRole('dialog')).toBeNull();
    });

    it('CASCA-13 Esc fecha o painel', async () => {
      simularLargura('celular');
      const usuario = userEvent.setup();
      renderizar('/inicio');
      await abrirPainel(usuario);
      await usuario.keyboard('{Escape}');
      expect(screen.queryByRole('dialog')).toBeNull();
    });

    it('CASCA-13 escolher um item fecha o painel', async () => {
      simularLargura('celular');
      const usuario = userEvent.setup();
      renderizar('/inicio');
      const painel = await abrirPainel(usuario);
      await usuario.click(within(painel).getByRole('link', { name: /Questões/ }));
      expect(screen.queryByRole('dialog')).toBeNull();
    });
  });

  /** As paradas do Tab a partir do começo da página, pelo nome acessível de cada uma. */
  async function paradasDoTab(quantas: number) {
    const usuario = userEvent.setup();
    const paradas: string[] = [];
    for (let i = 0; i < quantas; i += 1) {
      await usuario.tab();
      const foco = document.activeElement as HTMLElement;
      paradas.push(foco.getAttribute('aria-label') ?? foco.textContent?.replace('Grátis', '') ?? '');
    }
    return { usuario, paradas };
  }

  it('CASCA-15 a partir de 768px o Tab passa por "Pular para o conteúdo", logo, itens e "Menu da conta", nesta ordem', async () => {
    simularLargura('desktop');
    renderizar('/inicio', ITENS);
    const { paradas } = await paradasDoTab(7);
    expect(paradas).toEqual(['Pular para o conteúdo', 'Kofi Concursos', 'Tela Inicial', 'Questões', 'Meu Caderno', 'Buscar', 'Menu da conta']);
    expect(screen.getByRole('link', { name: 'Kofi Concursos' })).toBeTruthy();
  });

  it('CASCA-15 abaixo de 768px o Tab passa por "Pular para o conteúdo", "Abrir menu", logo e "Menu da conta", nesta ordem', async () => {
    simularLargura('celular');
    renderizar('/inicio', ITENS);
    const { paradas } = await paradasDoTab(5);
    expect(paradas).toEqual(['Pular para o conteúdo', 'Abrir menu', 'Kofi Concursos', 'Buscar', 'Menu da conta']);
  });

  it('CASCA-15 "Pular para o conteúdo" é a primeira parada e leva o foco ao conteúdo', async () => {
    simularLargura('desktop');
    renderizar('/inicio');
    const { usuario, paradas } = await paradasDoTab(1);
    expect(paradas).toEqual(['Pular para o conteúdo']);
    await usuario.keyboard('{Enter}');
    expect(document.activeElement).toBe(screen.getByRole('main'));
  });
});
