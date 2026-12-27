// @vitest-environment jsdom
import { cleanup, configure, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NuqsTestingAdapter, type UrlUpdateEvent } from 'nuqs/adapters/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ListaApostilas } from './lista-apostilas';

afterEach(cleanup);

// A espera da busca e a fila de URL do nuqs são de verdade; com a máquina carregada, 1 s não basta.
configure({ asyncUtilTimeout: 3000 });

const LISTA = {
  linhas: [{ id: '01900000-0000-7000-8000-0000000000a1', codigo: 'DI-1.A-INICIANTE', titulo: 'Diplomacia', trilha: 'iniciante' as const, status: 'publicado' as const, duracaoMin: 15, versao: 2 }],
  pagina: 1,
  totalPaginas: 3,
  total: 101,
};

/** A lista aberta com a URL dada; devolve o espião das mudanças de URL que ela pede. */
function abrirLista(busca: string) {
  const mudancas = vi.fn<(evento: UrlUpdateEvent) => void>();
  render(
    <NuqsTestingAdapter searchParams={busca} onUrlUpdate={mudancas} hasMemory>
      <ListaApostilas lista={LISTA} />
    </NuqsTestingAdapter>,
  );
  const ultimaUrl = () => mudancas.mock.lastCall?.[0].queryString;
  return { mudancas, ultimaUrl };
}

describe('lista de apostilas', () => {
  it('CONTEUDO-17 a busca vai para a URL 300 ms depois da última tecla, a partir de 2 letras, e volta à primeira página', async () => {
    const { mudancas, ultimaUrl } = abrirLista('?concurso=c1&pagina=2');
    const busca = screen.getByRole('searchbox', { name: 'Buscar apostilas' });

    await userEvent.type(busca, 'd');
    await new Promise((fim) => setTimeout(fim, 400));
    expect(mudancas).not.toHaveBeenCalled();

    await userEvent.type(busca, 'ip');
    await waitFor(() => expect(ultimaUrl()).toBe('?concurso=c1&q=dip'));

    await userEvent.type(busca, '{Escape}');
    await waitFor(() => expect(ultimaUrl()).toBe('?concurso=c1'));
    expect((busca as HTMLInputElement).value).toBe('');
  });

  it('CONTEUDO-17 trilha e status vão para a URL na hora, cada filtro ativo sai no X e "Limpar filtros" tira todos', async () => {
    const { ultimaUrl } = abrirLista('?concurso=c1&pagina=3&q=dip');

    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Trilha' }), 'avancado');
    await waitFor(() => expect(ultimaUrl()).toBe('?concurso=c1&q=dip&trilha=avancado'));

    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Status' }), 'rascunho');
    await waitFor(() => expect(ultimaUrl()).toBe('?concurso=c1&q=dip&trilha=avancado&status=rascunho'));

    await userEvent.click(screen.getByRole('button', { name: 'Remover filtro Trilha: Avançada' }));
    await waitFor(() => expect(ultimaUrl()).toBe('?concurso=c1&q=dip&status=rascunho'));

    await userEvent.click(screen.getByRole('button', { name: 'Limpar filtros' }));
    await waitFor(() => expect(ultimaUrl()).toBe('?concurso=c1'));
  });

  it('CONTEUDO-16 mostra o total, a ordem e a paginação com os filtros mantidos nos links', () => {
    abrirLista('?concurso=c1&trilha=iniciante');
    expect(screen.getByText('101 apostilas encontradas, em ordem de código')).toBeTruthy();
    expect(screen.getByText('Página 1 de 3')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Próxima' }).getAttribute('href')).toBe('/admin/conteudos?concurso=c1&pagina=2&trilha=iniciante');
  });
});
