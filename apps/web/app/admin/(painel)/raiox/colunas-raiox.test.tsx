// @vitest-environment jsdom
import type { NoDoRaioX } from '@kofi/contracts';
import { ProvedorFeedback } from '@kofi/ui';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { envioFeito, responderFetch } from '../../../../teste/fetch-falso';
import { ColunasRaioX } from './colunas-raiox';

const roteador = { refresh: vi.fn() };
vi.mock('next/navigation', () => ({ useRouter: () => roteador }));

afterEach(() => [cleanup(), vi.unstubAllGlobals(), roteador.refresh.mockClear()]);

const CONCURSO = '01900000-0000-7000-8000-00000000c0de';
const id = (n: number) => `01900000-0000-7000-8000-${String(n).padStart(12, '0')}`;
const no = (n: number, paiId: string | null, codigo: string, nivel: 1 | 2 | 3, questoes = 0, apostilas = 0): NoDoRaioX => ({
  id: id(n),
  paiId,
  codigo,
  nome: `Nome ${codigo}`,
  nivel,
  questoes,
  apostilas,
});

/** Duas frentes; a DI tem dois itens, e o DI-1 tem dois subtópicos. */
const ARVORE: NoDoRaioX[] = [
  no(1, null, 'DI', 1),
  no(2, null, 'HB', 1),
  no(3, id(1), 'DI-1', 2),
  no(4, id(1), 'DI-2', 2),
  no(5, id(2), 'HB-1', 2),
  no(6, id(3), 'DI-1.A', 3, 12, 1),
  no(7, id(3), 'DI-1.B', 3, 1, 0),
];

function abrir(arvore: NoDoRaioX[] = ARVORE) {
  const usuario = userEvent.setup();
  render(
    <>
      <ProvedorFeedback />
      <ColunasRaioX concursoId={CONCURSO} arvore={arvore} />
    </>,
  );
  const coluna = (titulo: string) => screen.getByRole('region', { name: titulo });
  const codigos = (titulo: string) => within(coluna(titulo)).queryAllByRole('listitem').map((linha) => linha.textContent);
  return { usuario, coluna, codigos };
}

describe('ColunasRaioX', () => {
  it('ARVORE-32 mostra as colunas "Frentes", "Itens" e "Subtópicos", com as frentes na ordem do Raio X, cada uma com código e nome', () => {
    const { coluna, codigos } = abrir();
    for (const titulo of ['Frentes', 'Itens', 'Subtópicos']) expect(coluna(titulo)).toBeTruthy();
    expect(codigos('Frentes')).toEqual(['DINome DI', 'HBNome HB']);
    expect(codigos('Itens')).toEqual([]);
  });

  it('ARVORE-33 escolher a frente mostra os itens dela, e escolher o item mostra os subtópicos com questões e apostilas', async () => {
    const { usuario, coluna, codigos } = abrir();
    await usuario.click(within(coluna('Frentes')).getByRole('button', { name: /DI/ }));
    expect(codigos('Itens')).toEqual(['DI-1Nome DI-1', 'DI-2Nome DI-2']);
    expect(codigos('Subtópicos')).toEqual([]);

    await usuario.click(within(coluna('Itens')).getByRole('button', { name: /DI-1/ }));
    expect(codigos('Subtópicos')).toEqual(['DI-1.ANome DI-1.A12 questões · 1 apostila', 'DI-1.BNome DI-1.B1 questão · 0 apostilas']);

    // Trocar de frente mostra os itens dela e limpa os subtópicos.
    await usuario.click(within(coluna('Frentes')).getByRole('button', { name: /HB/ }));
    expect(codigos('Itens')).toEqual(['HB-1Nome HB-1']);
    expect(codigos('Subtópicos')).toEqual([]);
  });

  it('ARVORE-33 marcar a caixa da frente também mostra os itens dela, e a do item os subtópicos dele', async () => {
    const { usuario, coluna, codigos } = abrir();
    await usuario.click(within(coluna('Frentes')).getByRole('checkbox', { name: 'Marcar DI' }));
    expect(codigos('Itens')).toEqual(['DI-1Nome DI-1', 'DI-2Nome DI-2']);

    await usuario.click(within(coluna('Itens')).getByRole('checkbox', { name: 'Marcar DI-1' }));
    expect(codigos('Subtópicos').map((texto) => texto.slice(0, 6))).toEqual(['DI-1.A', 'DI-1.B']);
    expect([within(coluna('Frentes')).getByRole('checkbox', { name: 'Marcar DI' }), within(coluna('Itens')).getByRole('checkbox', { name: 'Marcar DI-1' })].map((caixa) => (caixa as HTMLInputElement).checked)).toEqual([true, true]);
  });

  it('ARVORE-34 sem Raio X, mostra "Nenhum Raio X neste concurso." no lugar das colunas', () => {
    abrir([]);
    expect(screen.getByText('Nenhum Raio X neste concurso.')).toBeTruthy();
    expect(screen.queryByRole('region', { name: 'Frentes' })).toBeNull();
  });

  it('ARVORE-35 "Excluir selecionados" pede confirmação com o número de marcados, e "Cancelar" fecha sem enviar nada', async () => {
    const espiao = responderFetch({});
    const { usuario, coluna } = abrir();
    expect((screen.getByRole('button', { name: 'Excluir selecionados' }) as HTMLButtonElement).disabled).toBe(true);
    await usuario.click(within(coluna('Frentes')).getByRole('checkbox', { name: 'Marcar HB' }));
    await usuario.click(within(coluna('Frentes')).getByRole('button', { name: /DI/ }));
    await usuario.click(within(coluna('Itens')).getByRole('checkbox', { name: 'Marcar DI-2' }));

    await usuario.click(screen.getByRole('button', { name: 'Excluir selecionados' }));
    const pergunta = screen.getByRole('alertdialog');
    expect(pergunta.textContent).toContain(
      'Excluir os 2 itens selecionados do Raio X? Os que têm itens abaixo, questões, apostilas ou dados ligados não serão excluídos.',
    );
    await usuario.click(within(pergunta).getByRole('button', { name: 'Cancelar' }));

    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(espiao).not.toHaveBeenCalled();
    expect((within(coluna('Frentes')).getByRole('checkbox', { name: 'Marcar HB' }) as HTMLInputElement).checked).toBe(true);
  });

  it('ARVORE-36 confirmar envia os marcados e mostra "N excluídos." e "N recusados." com o código e o motivo de cada recusado', async () => {
    const espiao = responderFetch({ excluidos: 1, recusados: [{ id: id(6), codigo: 'DI-1.A', motivo: 'tem_questoes_ou_apostilas' }] });
    const { usuario, coluna } = abrir();
    await usuario.click(within(coluna('Frentes')).getByRole('button', { name: /DI/ }));
    await usuario.click(within(coluna('Itens')).getByRole('button', { name: /DI-1/ }));
    await usuario.click(within(coluna('Subtópicos')).getByRole('checkbox', { name: 'Marcar DI-1.A' }));
    await usuario.click(within(coluna('Subtópicos')).getByRole('checkbox', { name: 'Marcar DI-1.B' }));

    await usuario.click(screen.getByRole('button', { name: 'Excluir selecionados' }));
    await usuario.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Excluir' }));

    expect(await screen.findByText('1 excluídos. 1 recusados.')).toBeTruthy();
    expect(screen.getByText('DI-1.A: Tem questões ou apostilas.')).toBeTruthy();
    expect(envioFeito(espiao)).toEqual(['/api/v1/admin/raiox/exclusoes', 'POST', { concursoId: CONCURSO, ids: [id(6), id(7)] }]);
    expect(roteador.refresh).toHaveBeenCalled();
    expect((within(coluna('Subtópicos')).getByRole('checkbox', { name: 'Marcar DI-1.A' }) as HTMLInputElement).checked).toBe(false);
  });
});
