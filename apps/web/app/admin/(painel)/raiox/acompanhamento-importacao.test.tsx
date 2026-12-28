// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ProvedorDados } from '../../../../cliente/provedor-dados';
import { responderFetch } from '../../../../teste/fetch-falso';
import { FaixaUltimaImportacao } from '../_importacao/faixa-importacao';
import { AcompanhamentoImportacao } from './acompanhamento-importacao';

const roteador = vi.hoisted(() => ({ refresh: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => roteador }));

const CONCURSO = '01900000-0000-7000-8000-000000000001';
const BASE = {
  id: '01900000-0000-7000-8000-0000000000aa',
  criadaEm: '02/12/2026 às 10:05',
  adminNome: 'Ana Admin',
  pacotesTotal: 3,
  recusadas: [],
};
const EM_ANDAMENTO = { ...BASE, status: 'em_andamento', pacotesProcessados: 1, contagens: { criados: 0, alterados: 0, mantidos: 0, recusados: 0 } };

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  roteador.refresh.mockReset();
});

/** O acompanhamento com a faixa da página, que é quem recarrega os totais ao fim (ADMIMP-09). */
function abrir() {
  const inicial = { importacao: EM_ANDAMENTO };
  render(
    <ProvedorDados>
      <FaixaUltimaImportacao tipo="raiox" concursoId={CONCURSO} urlUltima="/api/v1/admin/raiox/importacoes/ultima" inicial={inicial} />
      <AcompanhamentoImportacao concursoId={CONCURSO} inicial={inicial} />
    </ProvedorDados>,
  );
  return screen.getByRole('region', { name: 'Última importação' });
}

describe('acompanhamento da importação', () => {
  it('ARVORE-25 mostra os pacotes processados e, sem recarregar a página, passa a "Concluída" com as contagens (ARVORE-26)', async () => {
    const espiao = responderFetch({ importacao: { ...EM_ANDAMENTO, status: 'concluida', pacotesProcessados: 3, contagens: { criados: 4, alterados: 3, mantidos: 2, recusados: 1 } } });
    const secao = abrir();
    expect(within(secao).getByText('Em andamento')).toBeTruthy();
    expect(within(secao).getByText('1 de 3 pacotes de 500 linhas processados')).toBeTruthy();
    expect(within(secao).getByRole('progressbar', { name: 'Pacotes processados' }).getAttribute('aria-valuenow')).toBe('1');
    expect(within(secao).getByText('Confirmada em 02/12/2026 às 10:05 por Ana Admin')).toBeTruthy();

    expect(await within(secao).findByText('Concluída', {}, { timeout: 5000 })).toBeTruthy();
    expect(espiao.mock.calls[0]?.[0]).toBe(`/api/v1/admin/raiox/importacoes/ultima?concursoId=${CONCURSO}`);
    const contagem = (rotulo: string) => within(secao).getByText(rotulo).nextElementSibling?.textContent;
    expect([contagem('Criados'), contagem('Alterados'), contagem('Mantidos'), contagem('Recusados')]).toEqual(['4', '3', '2', '1']);
    expect(within(secao).queryByRole('progressbar')).toBeNull();
    // Os totais do Raio X, que vêm do servidor, são relidos.
    expect(roteador.refresh).toHaveBeenCalledTimes(1);
  });

  it('ARVORE-16 a importação que falha aparece como "Falhou", sem contagens', async () => {
    responderFetch({ importacao: { ...EM_ANDAMENTO, status: 'falhou' } });
    const secao = abrir();
    expect(await within(secao).findByText('Falhou', {}, { timeout: 5000 })).toBeTruthy();
    expect(within(secao).queryByText('Criados')).toBeNull();
    expect(within(secao).queryByRole('progressbar')).toBeNull();
  });
});
