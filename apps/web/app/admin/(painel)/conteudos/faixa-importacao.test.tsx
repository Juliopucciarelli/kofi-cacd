// @vitest-environment jsdom
import type { UltimaImportacaoRes } from '@kofi/contracts';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ProvedorDados } from '../../../../cliente/provedor-dados';
import { responderFetch } from '../../../../teste/fetch-falso';
import { TelaConteudos } from './tela-conteudos';

const navegador = vi.hoisted(() => ({ refresh: vi.fn(), replace: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => navegador }));

const CONCURSO = '01900000-0000-7000-8000-0000000000c1';
const ANDAMENTO = {
  id: '01900000-0000-7000-8000-0000000000c9',
  status: 'em_andamento' as const,
  criadaEm: '27/12/2026 às 16:45',
  adminNome: 'Duda Admin',
  pacotesProcessados: 2,
  pacotesTotal: 5,
  contagens: { criados: 0, alterados: 0, mantidos: 0, recusados: 0 },
  recusadas: [],
};
const CONCLUIDA = { importacao: { ...ANDAMENTO, status: 'concluida', pacotesProcessados: 5, contagens: { criados: 9, alterados: 1, mantidos: 0, recusados: 0 } } };

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  navegador.refresh.mockReset();
});

function mostrar(ultima: UltimaImportacaoRes) {
  render(
    <ProvedorDados>
      <TelaConteudos concursos={[{ valor: CONCURSO, rotulo: 'CACD' }]} concursoId={CONCURSO} ultima={ultima}>
        <table aria-label="Apostilas" />
      </TelaConteudos>
    </ProvedorDados>,
  );
}

const faixa = () => screen.getByRole('region', { name: 'Situação da importação' });

describe('faixa da última importação', () => {
  it('ADMIMP-03 sem importação no concurso, a faixa não aparece', () => {
    mostrar({ importacao: null });
    expect(screen.queryByRole('region', { name: 'Situação da importação' })).toBeNull();
  });

  it('ADMIMP-03 em andamento, acima da lista, com o status, a data e os pacotes; relida, passa a "Concluída" com o modal fechado', async () => {
    responderFetch(CONCLUIDA);
    mostrar({ importacao: ANDAMENTO });
    expect(faixa().compareDocumentPosition(screen.getByRole('table', { name: 'Apostilas' })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(within(faixa()).getByText('Em andamento')).toBeTruthy();
    expect(within(faixa()).getByText(/27\/12\/2026 às 16:45/)).toBeTruthy();
    expect(within(faixa()).getByText('2 de 5 pacotes processados')).toBeTruthy();

    expect(await within(faixa()).findByText('Concluída', {}, { timeout: 5000 })).toBeTruthy();
    expect(within(faixa()).queryByText(/pacotes processados/)).toBeNull();
  });

  it('ADMIMP-03 com o modal aberto, a faixa e o acompanhamento seguem a mesma leitura', async () => {
    responderFetch(CONCLUIDA);
    mostrar({ importacao: ANDAMENTO });
    await userEvent.click(screen.getByRole('button', { name: 'Importar' }));
    const acompanhamento = within(await screen.findByRole('dialog')).getByRole('region', { name: 'Última importação' });
    expect(await within(acompanhamento).findByText('Concluída', {}, { timeout: 5000 })).toBeTruthy();
    expect(within(screen.getByRole('region', { name: 'Situação da importação', hidden: true })).getByText('Concluída')).toBeTruthy();
  });

  it('ADMIMP-06 quando a importação sai de "Em andamento", a página é recarregada uma vez, com o modal fechado ou aberto', async () => {
    responderFetch(CONCLUIDA);
    mostrar({ importacao: ANDAMENTO });
    expect(await within(faixa()).findByText('Concluída', {}, { timeout: 5000 })).toBeTruthy();
    expect(navegador.refresh).toHaveBeenCalledTimes(1);

    cleanup();
    navegador.refresh.mockReset();
    mostrar({ importacao: ANDAMENTO });
    await userEvent.click(screen.getByRole('button', { name: 'Importar' }));
    expect(await within(await screen.findByRole('dialog')).findByText('Concluída', {}, { timeout: 5000 })).toBeTruthy();
    expect(navegador.refresh).toHaveBeenCalledTimes(1);
  });
});
