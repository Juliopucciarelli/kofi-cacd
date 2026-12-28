// @vitest-environment jsdom
import type { UltimaImportacaoRes } from '@kofi/contracts';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ProvedorDados } from '../../../../cliente/provedor-dados';
import { responderFetch } from '../../../../teste/fetch-falso';
import { TelaQuestoes } from '../questoes/tela-questoes';
import { TelaRaioX } from '../raiox/tela-raiox';
import { Totais } from './totais';

const roteador = vi.hoisted(() => ({ replace: vi.fn(), refresh: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => roteador }));

const CONCURSO = '01900000-0000-7000-8000-0000000000d1';
const RODANDO = {
  id: '01900000-0000-7000-8000-0000000000d9',
  status: 'em_andamento' as const,
  criadaEm: '26/12/2026 às 08:15',
  adminNome: 'Eva Admin',
  pacotesProcessados: 3,
  pacotesTotal: 6,
  contagens: { criados: 0, alterados: 0, mantidos: 0, recusados: 0 },
  recusadas: [],
};

type Tela = (props: { concursos: { valor: string; rotulo: string }[]; concursoId: string; ultima: UltimaImportacaoRes; children?: ReactNode }) => ReactNode;

const PAGINAS: { id: string; Tela: Tela; titulo: string; modal: string; campo: string; total: string; urlUltima: string }[] = [
  { id: 'ADMIMP-07', Tela: TelaQuestoes, titulo: 'Questões', modal: 'Importar questões', campo: 'CSV de questões', total: 'Discursiva', urlUltima: '/api/v1/admin/questoes/importacoes/ultima' },
  { id: 'ADMIMP-08', Tela: TelaRaioX, titulo: 'Raio X', modal: 'Importar Raio X', campo: 'CSV do Raio X', total: 'Subtópicos', urlUltima: '/api/v1/admin/raiox/importacoes/ultima' },
];

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  roteador.refresh.mockReset();
});

function abrirPagina({ Tela, total }: (typeof PAGINAS)[number], ultima: UltimaImportacaoRes) {
  render(
    <ProvedorDados>
      <Tela concursos={[{ valor: CONCURSO, rotulo: 'CACD' }]} concursoId={CONCURSO} ultima={ultima}>
        <Totais
          itens={[
            ['Primeiro', 11],
            ['Segundo', 22],
            [total, 33],
          ]}
        />
      </Tela>
    </ProvedorDados>,
  );
}

describe('Questões e Raio X no padrão de importação', () => {
  it.each(PAGINAS)('$id a página mostra "Importar", o concurso, a faixa e os totais; o modal tem o CSV e o acompanhamento', async (pagina) => {
    abrirPagina(pagina, { importacao: RODANDO });
    expect(screen.getByRole('heading', { level: 1, name: pagina.titulo })).toBeTruthy();
    expect((screen.getByRole('combobox', { name: 'Concurso' }) as HTMLSelectElement).value).toBe(CONCURSO);
    expect(within(screen.getByRole('region', { name: 'Situação da importação' })).getByText('3 de 6 pacotes processados')).toBeTruthy();
    expect(screen.getByText(pagina.total).nextElementSibling?.textContent).toBe('33');
    expect(screen.queryByLabelText(pagina.campo)).toBeNull();

    await userEvent.click(screen.getByRole('button', { name: 'Importar' }));
    const modal = await screen.findByRole('dialog', { name: pagina.modal });
    expect(modal.className).toContain('md:max-w-modal-lg');
    expect((within(modal).getByRole('combobox', { name: 'Concurso' }) as HTMLSelectElement).value).toBe(CONCURSO);
    expect(within(modal).getByLabelText(pagina.campo)).toBeTruthy();
    expect(within(modal).getByRole('button', { name: 'Ver prévia' })).toBeTruthy();
    expect(within(within(modal).getByRole('region', { name: 'Última importação' })).getByText(/Eva Admin/)).toBeTruthy();
  });

  it.each(PAGINAS)('ADMIMP-09 em $titulo, quando a importação sai de "Em andamento", os totais da página são recarregados', async (pagina) => {
    const espiao = responderFetch({ importacao: { ...RODANDO, status: 'concluida', pacotesProcessados: 6 } });
    abrirPagina(pagina, { importacao: RODANDO });
    expect(await within(screen.getByRole('region', { name: 'Situação da importação' })).findByText('Concluída', {}, { timeout: 5000 })).toBeTruthy();
    expect(espiao.mock.calls[0]?.[0]).toBe(`${pagina.urlUltima}?concursoId=${CONCURSO}`);
    expect(roteador.refresh).toHaveBeenCalledTimes(1);
  });
});
