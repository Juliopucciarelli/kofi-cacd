// @vitest-environment jsdom
import type { ListaQuestoesRes } from '@kofi/contracts';
import { ProvedorFeedback } from '@kofi/ui';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ARVORE_FALSA, idFalso } from '../../../../teste/arvore-falsa';
import { envioFeito, responderFetch } from '../../../../teste/fetch-falso';
import { ListaQuestoes } from './lista-questoes';

const recarregar = vi.hoisted(() => vi.fn());
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: recarregar }) }));

afterEach(() => [cleanup(), vi.unstubAllGlobals(), recarregar.mockClear()]);

const CONCURSO = '01900000-0000-7000-8000-00000000c0de';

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
      <ProvedorFeedback />
      <ListaQuestoes concursoId={CONCURSO} lista={lista} arvore={ARVORE_FALSA} />
    </NuqsTestingAdapter>,
  );
  return { caixa: (nome: string) => screen.getByRole('checkbox', { name: nome }) as HTMLInputElement };
}

/** Marca as linhas dadas e usa "Excluir" da barra; devolve a pergunta aberta. */
async function pedirExclusao(usuario: ReturnType<typeof userEvent.setup>, caixa: (nome: string) => HTMLInputElement, codigos: string[]) {
  for (const codigo of codigos) await usuario.click(caixa(`Marcar ${codigo}`));
  await usuario.click(within(screen.getByRole('toolbar', { name: 'Ações em massa' })).getByRole('button', { name: 'Excluir' }));
  return screen.getByRole('alertdialog');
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

  it('ARVORE-43 "Excluir" pede confirmação com o número de marcadas, e "Cancelar" fecha sem enviar nada', async () => {
    const espiao = responderFetch({});
    const usuario = userEvent.setup();
    const { caixa } = abrir();

    const pergunta = await pedirExclusao(usuario, caixa, ['Q-001', 'Q-003']);
    expect(pergunta.textContent).toContain('Excluir as 2 questões selecionadas? As que algum aluno já usou ficam inativas; as outras são apagadas.');
    await usuario.click(within(pergunta).getByRole('button', { name: 'Cancelar' }));

    expect([screen.queryByRole('alertdialog'), espiao.mock.calls.length, caixa('Marcar Q-001').checked]).toEqual([null, 0, true]);
  });

  it('ARVORE-44 confirmar envia as marcadas, mostra "N apagadas. N desativadas.", limpa a seleção e recarrega a lista', async () => {
    const espiao = responderFetch({ apagadas: 1, desativadas: 1, recusados: [] });
    const usuario = userEvent.setup();
    const { caixa } = abrir();

    const pergunta = await pedirExclusao(usuario, caixa, ['Q-001', 'Q-002']);
    await usuario.click(within(pergunta).getByRole('button', { name: 'Excluir' }));

    expect(await screen.findByText('1 apagadas. 1 desativadas.')).toBeTruthy();
    expect(envioFeito(espiao)).toEqual(['/api/v1/admin/questoes/exclusoes', 'POST', { concursoId: CONCURSO, ids: [linha(1).id, linha(2).id] }]);
    expect(recarregar).toHaveBeenCalled();
    expect(caixa('Marcar Q-001').checked).toBe(false);
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });

  it('ARVORE-46 "Mover" abre "Mover para outro subtópico", envia as marcadas com o subtópico escolhido e mostra "N movidas."', async () => {
    const espiao = responderFetch({ movidas: 2, recusados: [] });
    const usuario = userEvent.setup();
    const { caixa } = abrir();

    for (const codigo of ['Q-001', 'Q-003']) await usuario.click(caixa(`Marcar ${codigo}`));
    await usuario.click(within(screen.getByRole('toolbar', { name: 'Ações em massa' })).getByRole('button', { name: 'Mover' }));
    const modal = screen.getByRole('dialog', { name: 'Mover para outro subtópico' });
    const escolher = (rotulo: string, n: number) => usuario.selectOptions(within(modal).getByRole('combobox', { name: rotulo }), idFalso(n));
    await escolher('Frente', 5);
    await escolher('Item', 6);
    await escolher('Subtópico', 7);
    await usuario.click(within(modal).getByRole('button', { name: 'Mover' }));

    expect(await screen.findByText('2 movidas.')).toBeTruthy();
    expect([envioFeito(espiao), recarregar.mock.calls.length > 0, caixa('Marcar Q-003').checked, screen.queryByRole('dialog')]).toEqual([
      ['/api/v1/admin/questoes/movimentos', 'POST', { concursoId: CONCURSO, ids: [linha(1).id, linha(3).id], subtopicoId: idFalso(7) }],
      true,
      false,
      null,
    ]);
  });
});
