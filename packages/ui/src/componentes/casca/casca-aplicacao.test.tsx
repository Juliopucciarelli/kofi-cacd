// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import { House, ListChecks, NotebookPen, Search } from 'lucide-react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CascaAplicacao, type ItemNavegacao, itemAtivo } from './casca-aplicacao';

const caminhoAtual = vi.hoisted(() => ({ valor: '/inicio' }));
vi.mock('next/navigation', () => ({ usePathname: () => caminhoAtual.valor }));

afterEach(cleanup);

const ITENS: ItemNavegacao[] = [
  { chave: 'inicio', rotulo: 'Tela Inicial', rota: '/inicio', icone: House },
  { chave: 'questoes', rotulo: 'Questões', rota: '/questoes', icone: ListChecks },
  { chave: 'caderno', rotulo: 'Meu Caderno', rota: '/caderno', icone: NotebookPen, gratis: true },
];

function renderizar(caminho: string, itens = ITENS) {
  caminhoAtual.valor = caminho;
  render(
    <CascaAplicacao itens={itens} recursosTopo={[{ chave: 'busca', rotulo: 'Buscar', icone: Search }]}>
      <h1>Conteúdo</h1>
    </CascaAplicacao>,
  );
  return within(screen.getByRole('navigation', { name: 'Menu principal' }));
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
});
