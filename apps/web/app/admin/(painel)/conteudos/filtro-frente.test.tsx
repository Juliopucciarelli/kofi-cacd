// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NuqsTestingAdapter, type UrlUpdateEvent } from 'nuqs/adapters/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ListaApostilas } from './lista-apostilas';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));

const DI = '01900000-0000-7000-8000-0000000000f1';
const HB = '01900000-0000-7000-8000-0000000000f2';
const FRENTES = [
  { valor: DI, rotulo: 'DI · Diplomacia' },
  { valor: HB, rotulo: 'HB · História do Brasil' },
];
const VAZIA = { linhas: [], pagina: 1, totalPaginas: 1, total: 0 };

afterEach(cleanup);

/** A lista com as frentes, aberta na URL dada; devolve a última URL que ela pediu. */
function listaNaUrl(url: string) {
  const aoMudarUrl = vi.fn<(evento: UrlUpdateEvent) => void>();
  render(
    <NuqsTestingAdapter onUrlUpdate={aoMudarUrl} searchParams={url}>
      <ListaApostilas frentes={FRENTES} lista={VAZIA} />
    </NuqsTestingAdapter>,
  );
  return () => aoMudarUrl.mock.lastCall?.[0].queryString;
}

const campoFrente = () => screen.getByRole('combobox', { name: 'Frente' }) as HTMLSelectElement;

describe('filtro por frente', () => {
  it('ADMIMP-15 escolher a frente põe frente=<id> na URL e volta à primeira página', async () => {
    const pedida = listaNaUrl('?concurso=c1&pagina=4&trilha=avancado');
    expect([...campoFrente().options].map(({ textContent }) => textContent)).toEqual(['Todas', 'DI · Diplomacia', 'HB · História do Brasil']);
    await userEvent.selectOptions(campoFrente(), HB);
    await waitFor(() => expect(pedida()).toBe(`?concurso=c1&trilha=avancado&frente=${HB}`));
  });

  it('ADMIMP-15 a frente ativa aparece como filtro removível, e o X a tira da URL', async () => {
    const pedida = listaNaUrl(`?concurso=c1&frente=${DI}&pagina=2`);
    expect(campoFrente().value).toBe(DI);
    await userEvent.click(screen.getByRole('button', { name: 'Remover filtro Frente: DI · Diplomacia' }));
    await waitFor(() => expect(pedida()).toBe('?concurso=c1'));
  });

  it('ADMIMP-15 "Limpar filtros" tira a frente com os demais filtros', async () => {
    const pedida = listaNaUrl(`?concurso=c1&status=rascunho&frente=${DI}&q=dip`);
    await userEvent.click(screen.getAllByRole('button', { name: 'Limpar filtros' })[0] as HTMLElement);
    await waitFor(() => expect(pedida()).toBe('?concurso=c1'));
  });

  it('ADMIMP-16 a frente da URL que não é do concurso não aparece como filtro ativo', () => {
    listaNaUrl('?concurso=c1&frente=01900000-0000-7000-8000-0000000000ff');
    expect(campoFrente().value).toBe('');
    expect(screen.queryByRole('button', { name: /^Remover filtro Frente/ })).toBeNull();
    expect(screen.getByText('Nenhuma apostila neste concurso.')).toBeTruthy();
  });
});
