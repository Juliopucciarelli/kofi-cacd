// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ProvedorDados } from '../../../../cliente/provedor-dados';
import { TelaConteudos } from './tela-conteudos';

vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }) }));

const CONCURSO = '01900000-0000-7000-8000-000000000001';

afterEach(cleanup);

/** A tela com a última importação de apostilas dada, com o modal "Importar" aberto (ADMIMP-02). */
async function abrirTela(status: 'em_andamento' | 'concluida' | 'falhou', pacotesProcessados: number) {
  const ultima = {
    importacao: {
      id: '01900000-0000-7000-8000-0000000000cc',
      status,
      criadaEm: '27/12/2026 às 14:10',
      adminNome: 'Bia Admin',
      pacotesProcessados,
      pacotesTotal: 8,
      contagens: { criados: 352, alterados: 4, mantidos: 1, recusados: 3 },
      recusadas: [{ arquivo: 'Resumo.md', motivo: 'Nome fora do padrão' }],
    },
  };
  render(
    <ProvedorDados>
      <TelaConteudos concursos={[{ valor: CONCURSO, rotulo: 'CACD' }]} concursoId={CONCURSO} ultima={ultima} />
    </ProvedorDados>,
  );
  await userEvent.click(screen.getByRole('button', { name: 'Importar' }));
  return screen.findByRole('region', { name: 'Última importação' });
}

describe('tela de conteúdos', () => {
  it('CONTEUDO-15 a importação de apostilas "Em andamento" mostra os pacotes de 50 apostilas processados do total', async () => {
    const secao = await abrirTela('em_andamento', 3);
    expect(within(secao).getByText('Em andamento')).toBeTruthy();
    expect(within(secao).getByText('3 de 8 pacotes de 50 apostilas processados')).toBeTruthy();
  });

  it('CONTEUDO-15 a importação concluída mostra o status, quem confirmou e as contagens de criadas, alteradas, mantidas e recusadas', async () => {
    const secao = await abrirTela('concluida', 8);
    expect(within(secao).getByText('Concluída')).toBeTruthy();
    expect(within(secao).getByText(/Bia Admin/)).toBeTruthy();
    const total = (rotulo: string) => within(secao).getByText(rotulo).nextElementSibling?.textContent;
    expect(['Criadas', 'Alteradas', 'Mantidas', 'Recusadas'].map(total)).toEqual(['352', '4', '1', '3']);
  });

  it('CONTEUDO-13 a importação que falhou aparece como "Falhou", sem andamento e sem contagens', async () => {
    const secao = await abrirTela('falhou', 2);
    expect(within(secao).getByText('Falhou')).toBeTruthy();
    expect(within(secao).queryByText(/pacotes de 50 apostilas/)).toBeNull();
    expect(within(secao).queryByText('Criadas')).toBeNull();
  });
});
