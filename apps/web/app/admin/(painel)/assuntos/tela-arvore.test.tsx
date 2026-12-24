// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ProvedorDados } from '../../../../cliente/provedor-dados';
import { CONCURSO_CACD, CSV_UMA_FRENTE, PREVIA_VAZIA } from '../../../../teste/tela-arvore';
import { TelaArvore } from './tela-arvore';

vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }) }));

const importacao = (status: string, pacotesProcessados: number, criados = 0) => ({
  importacao: {
    id: '01900000-0000-7000-8000-0000000000aa',
    status,
    criadaEm: '24/12/2026 às 12:47',
    adminNome: 'Ana Admin',
    pacotesProcessados,
    pacotesTotal: 3,
    contagens: { criados, alterados: 0, mantidos: 0, recusados: 0 },
    recusadas: [],
  },
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('tela da árvore', () => {
  it('ARVORE-25 depois de confirmar, o acompanhamento passa de "Em andamento" a "Concluída" sem recarregar a página', async () => {
    // O servidor: a última importação está em andamento nas duas primeiras leituras e depois conclui.
    let leituras = 0;
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (url.endsWith('/previa')) return Response.json(PREVIA_VAZIA);
        if (url.includes('/ultima')) {
          leituras += 1;
          return Response.json(leituras <= 2 ? importacao('em_andamento', leituras) : importacao('concluida', 3, 654));
        }
        return Response.json({ tipo: 'iniciada', id: '01900000-0000-7000-8000-0000000000aa' });
      }),
    );
    const usuario = userEvent.setup();
    render(
      <ProvedorDados>
        <TelaArvore concursos={[{ valor: CONCURSO_CACD, rotulo: 'CACD' }]} concursoId={CONCURSO_CACD} ultima={{ importacao: null }} />
      </ProvedorDados>,
    );
    const secao = screen.getByRole('region', { name: 'Última importação' });
    expect(within(secao).getByText('Nenhuma importação feita para este concurso.')).toBeTruthy();

    await usuario.upload(screen.getByLabelText('Arquivo CSV da árvore'), new File([CSV_UMA_FRENTE], 'arvore.csv', { type: 'text/csv' }));
    await usuario.click(screen.getByRole('button', { name: 'Ver prévia' }));
    await usuario.click(await screen.findByRole('button', { name: 'Confirmar importação' }));

    expect(await within(secao).findByText('Em andamento')).toBeTruthy();
    expect(screen.getByText('Importação em andamento')).toBeTruthy();
    expect(await within(secao).findByText('Concluída', {}, { timeout: 8000 })).toBeTruthy();
    expect(within(secao).getByText('Criados').nextElementSibling?.textContent).toBe('654');
    // Terminada, o importador volta ao começo: nada mais diz "em andamento" e a prévia gravada sai da tela.
    expect(screen.queryByText('Importação em andamento')).toBeNull();
    expect(screen.queryByRole('region', { name: 'Prévia da importação' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Ver prévia' })).toBeTruthy();
  }, 15_000);
});
