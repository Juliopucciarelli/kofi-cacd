// @vitest-environment jsdom
import { ProvedorFeedback } from '@kofi/ui';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { responderFetch as responder } from '../../../../teste/fetch-falso';
import ErroAdmins from './error';
import { type LinhaAdmins, TabelaAdmins } from './tabela-admins';

const roteador = vi.hoisted(() => ({ refresh: vi.fn(), replace: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => roteador }));

afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllGlobals();
  cleanup();
});

const EU = '0190a000-0000-7000-8000-000000000001';
const BIA = '0190a000-0000-7000-8000-000000000002';
const CAIO = '0190a000-0000-7000-8000-000000000003';

const LINHAS: LinhaAdmins[] = [
  { tipo: 'admin', id: EU, nome: 'Ana Eu', email: 'ana@kofi.test', ativo: true, data: '01/12/2026 às 09:00' },
  { tipo: 'admin', id: BIA, nome: 'Bia Souza', email: 'bia@kofi.test', ativo: true, data: 'Nunca' },
  { tipo: 'admin', id: CAIO, nome: 'Caio Lima', email: 'caio@kofi.test', ativo: false, data: 'Nunca' },
  { tipo: 'convite', id: '0190a000-0000-7000-8000-000000000009', email: 'novo@kofi.test', data: 'Expira em 25/12/2026 às 10:00' },
];

async function escolher(nome: string, acao: 'Desativar' | 'Reativar') {
  const usuario = userEvent.setup();
  render(
    <>
      <ProvedorFeedback />
      <TabelaAdmins linhas={LINHAS} meuId={EU} />
    </>,
  );
  await usuario.click(screen.getByRole('button', { name: `Ações de ${nome}` }));
  await usuario.click(await screen.findByRole('menuitem', { name: acao }));
  return usuario;
}

describe('tabela de administradores', () => {
  it('ADMAUTH-30 mostra situação, último acesso e o convite pendente com a validade', () => {
    render(<TabelaAdmins linhas={LINHAS} meuId={EU} />);
    const linhas = within(screen.getByRole('table', { name: 'Administradores' })).getAllByRole('row').slice(1);
    expect(linhas.map((linha) => within(linha).getAllByRole('cell').slice(0, 4).map((celula) => celula.textContent))).toEqual([
      ['Ana Eu', 'ana@kofi.test', 'Ativo', '01/12/2026 às 09:00'],
      ['Bia Souza', 'bia@kofi.test', 'Ativo', 'Nunca'],
      ['Caio Lima', 'caio@kofi.test', 'Desativado', 'Nunca'],
      ['—', 'novo@kofi.test', 'Convite pendente', 'Expira em 25/12/2026 às 10:00'],
    ]);
  });

  it('ADMAUTH-52 "Desativar" pede confirmação com o nome antes de enviar; "Cancelar" não envia nada', async () => {
    const espiao = responder({ id: BIA, ativo: false });
    const usuario = await escolher('Bia Souza', 'Desativar');

    const dialogo = screen.getByRole('alertdialog', { name: 'Desativar administrador' });
    expect(within(dialogo).getByText('Desativar Bia Souza?')).toBeTruthy();
    expect(espiao).not.toHaveBeenCalled();
    await usuario.click(within(dialogo).getByRole('button', { name: 'Cancelar' }));
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
    expect(espiao).not.toHaveBeenCalled();
  });

  it('ADMAUTH-31 confirmar "Desativar" chama a rota, mostra o toast e atualiza a lista', async () => {
    const espiao = responder({ id: BIA, ativo: false });
    const usuario = await escolher('Bia Souza', 'Desativar');
    await usuario.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Desativar' }));

    expect(await screen.findByText('Conta de Bia Souza desativada.')).toBeTruthy();
    const [url, init] = espiao.mock.calls[0] ?? [];
    expect([url, init?.method]).toEqual([`/api/v1/admin/admins/${BIA}/desativar`, 'POST']);
    expect(roteador.refresh).toHaveBeenCalled();
    expect(roteador.replace).not.toHaveBeenCalled();
  });

  it('ADMAUTH-52 "Reativar" pede confirmação com o nome e, confirmado, reativa (ADMAUTH-32)', async () => {
    const espiao = responder({ id: CAIO, ativo: true });
    const usuario = await escolher('Caio Lima', 'Reativar');
    const dialogo = screen.getByRole('alertdialog', { name: 'Reativar administrador' });
    expect(within(dialogo).getByText('Reativar Caio Lima?')).toBeTruthy();
    await usuario.click(within(dialogo).getByRole('button', { name: 'Reativar' }));

    expect(await screen.findByText('Conta de Caio Lima reativada.')).toBeTruthy();
    expect(espiao.mock.calls[0]?.[0]).toBe(`/api/v1/admin/admins/${CAIO}/reativar`);
  });

  it('ADMAUTH-33 a recusa do último admin ativo aparece em toast com o texto do catálogo', async () => {
    responder({ erro: { codigo: 'ultimo_admin_ativo', mensagem: 'x' } }, 409);
    const usuario = await escolher('Bia Souza', 'Desativar');
    await usuario.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Desativar' }));

    expect(await screen.findByText('Não é possível desativar o último administrador ativo.')).toBeTruthy();
    expect(roteador.refresh).not.toHaveBeenCalled();
  });

  it('ADMAUTH-51 quem desativa a própria conta vai para /admin/entrar', async () => {
    responder({ id: EU, ativo: false });
    const usuario = await escolher('Ana Eu', 'Desativar');
    await usuario.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Desativar' }));

    await waitFor(() => expect(roteador.replace).toHaveBeenCalledWith('/admin/entrar'));
  });

  it('ADMAUTH-53 falha ao carregar a lista mostra o estado de erro e o botão busca de novo', async () => {
    const retry = vi.fn();
    render(<ErroAdmins error={new Error('banco fora')} retry={retry} />);
    expect(screen.getByText('Não foi possível carregar os administradores.')).toBeTruthy();
    await userEvent.setup().click(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(retry).toHaveBeenCalledTimes(1);
  });
});
