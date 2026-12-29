// @vitest-environment jsdom
import type { ListaApostilasRes } from '@kofi/contracts';
import { cleanup, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { marcarEUsar, moverPara } from '../../../../teste/acoes-em-massa';
import { ARVORE_FALSA, idFalso } from '../../../../teste/arvore-falsa';
import { envioFeito, responderFetch } from '../../../../teste/fetch-falso';
import { abrirComUrl } from '../../../../teste/tela-com-url';
import { ListaApostilas } from './lista-apostilas';

const navegacao = vi.hoisted(() => ({ push: vi.fn(), refresh: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => navegacao }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

const CONCURSO = '01900000-0000-7000-8000-0000000c0c0c';

const apostila = (n: number, codigo: string): ListaApostilasRes['linhas'][number] => ({
  id: `01900000-0000-7000-8000-0000000000b${n}`,
  codigo,
  titulo: `Apostila ${n}`,
  trilha: 'iniciante',
  status: 'publicado',
  duracaoMin: 10,
  versao: 1,
});

const [A, B] = [apostila(1, 'DI-1.A-INICIANTE'), apostila(2, 'DI-1.B-INICIANTE')];

const abrirComSelecao = () =>
  abrirComUrl(<ListaApostilas lista={{ linhas: [A, B], pagina: 1, totalPaginas: 1, total: 2 }} emMassa={{ concursoId: CONCURSO, arvore: ARVORE_FALSA }} />);

describe('ações em massa na lista de apostilas', () => {
  it('ARVORE-49 as caixas marcam linhas e a do cabeçalho a página, com "N selecionadas", "Mover" e "Excluir", e o menu da linha segue com "Excluir"', async () => {
    const usuario = userEvent.setup();
    abrirComSelecao();

    await usuario.click(screen.getByRole('checkbox', { name: 'Marcar todas da página' }));
    const barra = screen.getByRole('toolbar', { name: 'Ações em massa' });
    expect([barra.textContent?.includes('2 selecionadas'), within(barra).getAllByRole('button').map((botao) => botao.textContent)]).toEqual([true, ['Mover', 'Excluir']]);

    await usuario.click(screen.getByRole('button', { name: `Ações de ${A.codigo}` }));
    expect(screen.getByRole('menuitem', { name: 'Excluir' })).toBeTruthy();
  });

  it('ARVORE-50 "Excluir" confirma com o número de marcadas e mostra "N excluídas." e "N recusadas." com o código e o motivo de cada recusada', async () => {
    const espiao = responderFetch({ excluidas: 1, recusados: [{ id: B.id, codigo: B.codigo, motivo: 'ja_lida' }] });
    const usuario = userEvent.setup();
    abrirComSelecao();

    await marcarEUsar(usuario, [A.codigo, B.codigo], 'Excluir');
    const pergunta = screen.getByRole('alertdialog');
    expect(pergunta.textContent).toContain('Excluir as 2 apostilas selecionadas? As já lidas por alunos não serão excluídas.');
    await usuario.click(within(pergunta).getByRole('button', { name: 'Excluir' }));

    expect(await screen.findByText('1 excluídas. 1 recusadas.')).toBeTruthy();
    expect(screen.getByText('DI-1.B-INICIANTE: Já lida por alunos.')).toBeTruthy();
    expect(envioFeito(espiao)).toEqual(['/api/v1/admin/conteudos/exclusoes', 'POST', { concursoId: CONCURSO, ids: [A.id, B.id] }]);
  });

  it('ARVORE-51 "Mover" envia as marcadas com o subtópico escolhido e mostra "N movidas." e "N recusadas." com o código de cada recusada', async () => {
    const espiao = responderFetch({ movidas: 1, recusados: [{ id: B.id, codigo: B.codigo, motivo: 'colide_no_destino' }] });
    const usuario = userEvent.setup();
    abrirComSelecao();

    await marcarEUsar(usuario, [A.codigo, B.codigo], 'Mover');
    await moverPara(usuario, 5, 6, 7);

    expect(await screen.findByText('1 movidas. 1 recusadas.')).toBeTruthy();
    expect(screen.getByText('DI-1.B-INICIANTE: Já existe apostila desta trilha no subtópico.')).toBeTruthy();
    expect([envioFeito(espiao), navegacao.refresh.mock.calls.length]).toEqual([
      ['/api/v1/admin/conteudos/movimentos', 'POST', { concursoId: CONCURSO, ids: [A.id, B.id], subtopicoId: idFalso(7) }],
      1,
    ]);
  });
});
