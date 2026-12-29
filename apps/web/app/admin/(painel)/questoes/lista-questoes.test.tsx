// @vitest-environment jsdom
import type { ListaQuestoesRes } from '@kofi/contracts';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { ListaQuestoes } from './lista-questoes';

afterEach(cleanup);

const linha = (n: number, ativa = true): ListaQuestoesRes['linhas'][number] => ({
  id: `01900000-0000-7000-8000-${String(n).padStart(12, '0')}`,
  codigo: `Q-00${n}`,
  tipo: 'certo_errado',
  subtopico: 'DI-1.A',
  ano: 2020,
  ativa,
});

const LISTA: ListaQuestoesRes = { linhas: [linha(1), linha(2, false), linha(3)], pagina: 1, totalPaginas: 2, total: 53 };

function abrir(lista: ListaQuestoesRes = LISTA, busca = '?concurso=c1') {
  render(
    <NuqsTestingAdapter searchParams={busca}>
      <ListaQuestoes lista={lista} />
    </NuqsTestingAdapter>,
  );
  return { caixa: (nome: string) => screen.getByRole('checkbox', { name: nome }) as HTMLInputElement };
}

describe('lista de questões', () => {
  it('ARVORE-40 mostra código, tipo, subtópico principal, ano e situação "Ativa" ou "Inativa"', () => {
    abrir();
    const linhas = within(screen.getByRole('table', { name: 'Questões' })).getAllByRole('row');
    expect(linhas[0]?.textContent).toBe('CódigoTipoSubtópico principalAnoSituação');
    expect(linhas.slice(1).map((linhaDaTabela) => linhaDaTabela.textContent)).toEqual([
      'Q-001Certo/erradoDI-1.A2020Ativa',
      'Q-002Certo/erradoDI-1.A2020Inativa',
      'Q-003Certo/erradoDI-1.A2020Ativa',
    ]);
  });

  it('ARVORE-41 com filtros e nenhuma questão, mostra "Nenhuma questão encontrada" no lugar da lista', () => {
    abrir({ linhas: [], pagina: 1, totalPaginas: 1, total: 0 }, '?concurso=c1&tipo=discursiva');
    expect(screen.getByText('Nenhuma questão encontrada')).toBeTruthy();
    expect(screen.queryByRole('table', { name: 'Questões' })).toBeNull();
  });

  it('ARVORE-42 a caixa da linha marca a linha e a do cabeçalho marca todas da página, com "N selecionadas", "Mover" e "Excluir"', async () => {
    const usuario = userEvent.setup();
    const { caixa } = abrir();
    expect(screen.queryByRole('toolbar', { name: 'Ações em massa' })).toBeNull();

    await usuario.click(caixa('Marcar Q-002'));
    const barra = screen.getByRole('toolbar', { name: 'Ações em massa' });
    expect(barra.textContent).toContain('1 selecionadas');
    expect(caixa('Marcar todas da página').indeterminate).toBe(true);

    await usuario.click(caixa('Marcar todas da página'));
    expect([caixa('Marcar Q-001').checked, caixa('Marcar Q-002').checked, caixa('Marcar Q-003').checked]).toEqual([true, true, true]);
    expect(within(barra).getByText('3 selecionadas')).toBeTruthy();
    expect(within(barra).getByRole('button', { name: 'Mover' })).toBeTruthy();
    expect(within(barra).getByRole('button', { name: 'Excluir' })).toBeTruthy();

    await usuario.click(caixa('Marcar todas da página'));
    expect(screen.queryByRole('toolbar', { name: 'Ações em massa' })).toBeNull();
  });
});
