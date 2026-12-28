// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ProvedorDados } from '../../../../cliente/provedor-dados';
import { responderFetch } from '../../../../teste/fetch-falso';
import { TelaQuestoes } from './tela-questoes';

vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }) }));

const CONCURSO = '01900000-0000-7000-8000-000000000001';

/** A importação de questões com 2 de 4 pacotes gravados, ou concluída com as contagens dadas. */
function importacaoDeQuestoes(status: 'em_andamento' | 'concluida', contagens = { criados: 0, alterados: 0, mantidos: 0, recusados: 0 }) {
  return {
    id: '01900000-0000-7000-8000-0000000000bb',
    status,
    criadaEm: '25/12/2026 às 09:30',
    adminNome: 'Bruno Admin',
    pacotesProcessados: status === 'concluida' ? 4 : 2,
    pacotesTotal: 4,
    contagens,
    recusadas: [],
  };
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('tela de questões', () => {
  it('IMPQ-18 com a importação "Em andamento" mostra os pacotes de 500 processados do total e, sem recarregar a página, as contagens ao concluir', async () => {
    const espiao = responderFetch({ importacao: importacaoDeQuestoes('concluida', { criados: 1800, alterados: 40, mantidos: 3, recusados: 2 }) });
    render(
      <ProvedorDados>
        <TelaQuestoes concursos={[{ valor: CONCURSO, rotulo: 'CACD' }]} concursoId={CONCURSO} ultima={{ importacao: importacaoDeQuestoes('em_andamento') }} />
      </ProvedorDados>,
    );
    // O acompanhamento completo e o importador ficam no modal "Importar" (ADMIMP-07).
    await userEvent.click(screen.getByRole('button', { name: 'Importar' }));
    const ultima = await screen.findByRole('region', { name: 'Última importação' });
    expect(within(ultima).getByText('2 de 4 pacotes de 500 linhas processados')).toBeTruthy();
    expect(within(ultima).getByText('Confirmada em 25/12/2026 às 09:30 por Bruno Admin')).toBeTruthy();

    expect(await within(ultima).findByText('Concluída', {}, { timeout: 5000 })).toBeTruthy();
    expect(espiao.mock.calls[0]?.[0]).toBe(`/api/v1/admin/questoes/importacoes/ultima?concursoId=${CONCURSO}`);
    const total = (rotulo: string) => within(ultima).getByText(rotulo).nextElementSibling?.textContent;
    expect(['Criadas', 'Alteradas', 'Mantidas', 'Recusadas'].map(total)).toEqual(['1800', '40', '3', '2']);
    expect(screen.getByLabelText('CSV de questões')).toBeTruthy();
  });
});
