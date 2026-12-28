// @vitest-environment jsdom
import { ProvedorFeedback } from '@kofi/ui';
import { cleanup, configure, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NuqsTestingAdapter, type UrlUpdateEvent } from 'nuqs/adapters/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { responderFetch as responder } from '../../../../teste/fetch-falso';
import { ListaApostilas } from './lista-apostilas';

const roteador = vi.hoisted(() => ({ push: vi.fn(), refresh: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => roteador }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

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
      <ProvedorFeedback />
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
    // No adaptador de teste do nuqs o termo da URL oscila antes de assentar; o campo termina vazio.
    await waitFor(() => expect((busca as HTMLInputElement).value).toBe(''));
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

const ID = LISTA.linhas[0]?.id ?? '';

/** Abre o menu da linha e escolhe a ação; devolve o usuário do teste. */
async function escolher(acao: 'Editar' | 'Excluir') {
  abrirLista('?concurso=c1');
  const usuario = userEvent.setup();
  await usuario.click(screen.getByRole('button', { name: 'Ações de DI-1.A-INICIANTE' }));
  await usuario.click(await screen.findByRole('menuitem', { name: acao }));
  return usuario;
}

describe('excluir apostila na lista', () => {
  it('CONTEUDO-21 "Excluir" pede confirmação com o código e o título antes de enviar; "Cancelar" não envia nada', async () => {
    const espiao = responder({ id: ID });
    const usuario = await escolher('Excluir');

    const dialogo = screen.getByRole('alertdialog', { name: 'Excluir apostila' });
    expect([dialogo.textContent?.includes('Excluir DI-1.A-INICIANTE, Diplomacia? A apostila sai do concurso e não volta.'), espiao.mock.calls.length]).toEqual([true, 0]);
    await usuario.click(within(dialogo).getByRole('button', { name: 'Cancelar' }));
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
    expect(espiao.mock.calls).toEqual([]);
  });

  it('CONTEUDO-20 confirmar chama o DELETE da apostila, mostra "Apostila DI-1.A-INICIANTE excluída." e atualiza a lista', async () => {
    const espiao = responder({ id: ID });
    const usuario = await escolher('Excluir');
    await usuario.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Excluir' }));

    expect(await screen.findByText('Apostila DI-1.A-INICIANTE excluída.')).toBeTruthy();
    const [url, init] = espiao.mock.calls[0] ?? [];
    expect([url, init?.method]).toEqual([`/api/v1/admin/conteudos/${ID}`, 'DELETE']);
    expect(roteador.refresh).toHaveBeenCalled();
  });

  it('CONTEUDO-20 a recusa da apostila já lida aparece com "Apostila já lida por alunos. Arquive em vez de excluir." e a lista não muda', async () => {
    responder({ erro: { codigo: 'apostila_ja_lida', mensagem: 'x' } }, 409);
    const usuario = await escolher('Excluir');
    await usuario.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Excluir' }));

    expect(await screen.findByText('Apostila já lida por alunos. Arquive em vez de excluir.')).toBeTruthy();
    expect(roteador.refresh).not.toHaveBeenCalled();
  });

  it('CONTEUDO-19 "Editar" no menu da linha abre a edição da apostila', async () => {
    await escolher('Editar');
    expect(roteador.push).toHaveBeenCalledWith(`/admin/conteudos/${ID}`);
  });
});
