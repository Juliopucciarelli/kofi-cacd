// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Inbox } from 'lucide-react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { EstadoErro } from './estado-erro';
import { EstadoVazio } from './estado-vazio';

afterEach(cleanup);

/** Links e botões que a área oferece. */
function acoes() {
  return [...screen.queryAllByRole('link'), ...screen.queryAllByRole('button')];
}

describe('EstadoVazio', () => {
  it('CASCA-30 mostra ícone, título, uma frase e um link como única ação', () => {
    const { container } = render(
      <EstadoVazio
        icone={Inbox}
        titulo="Nenhum caderno ainda"
        frase="Crie um caderno para guardar as questões que quer rever."
        acao={{ rotulo: 'Criar caderno', href: '/cadernos/novo' }}
      />,
    );
    expect(container.querySelectorAll('svg')).toHaveLength(1);
    expect(screen.getByText('Nenhum caderno ainda')).toBeTruthy();
    expect(screen.getByText('Crie um caderno para guardar as questões que quer rever.')).toBeTruthy();
    expect(acoes().map((acao) => [acao.textContent, acao.getAttribute('href')])).toEqual([['Criar caderno', '/cadernos/novo']]);
  });

  it('CASCA-30 com aoClicar a única ação é um botão que chama a função', () => {
    const aoClicar = vi.fn();
    render(<EstadoVazio icone={Inbox} titulo="Sem filtros" frase="Nenhuma questão com esses filtros." acao={{ rotulo: 'Limpar filtros', aoClicar }} />);
    expect(acoes().map((acao) => acao.textContent)).toEqual(['Limpar filtros']);
    fireEvent.click(screen.getByRole('button', { name: 'Limpar filtros' }));
    expect(aoClicar).toHaveBeenCalledTimes(1);
  });
});

describe('EstadoErro', () => {
  it('CASCA-31 mostra o que falhou e "Tentar novamente" chama a função uma vez', () => {
    const aoTentarNovamente = vi.fn();
    render(<EstadoErro oQueFalhou="Não foi possível carregar o desempenho." aoTentarNovamente={aoTentarNovamente} />);
    expect(screen.getByText('Não foi possível carregar o desempenho.')).toBeTruthy();
    expect(acoes().map((acao) => acao.textContent)).toEqual(['Tentar novamente']);
    fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(aoTentarNovamente).toHaveBeenCalledTimes(1);
  });
});
