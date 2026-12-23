// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ErroAuditoria from './error';
import { TabelaAuditoria } from './tabela-auditoria';

afterEach(cleanup);

const LINHA = {
  id: '0190a000-0000-7000-8000-000000000044',
  data: '02/12/2026 às 14:05',
  ator: { nome: 'Ana Admin', email: 'ana@kofi.test' },
  acao: 'Administrador desativado',
  alvo: 'bia@kofi.test',
  antes: JSON.stringify({ email: 'bia@kofi.test', ativo: true }, null, 2),
  depois: JSON.stringify({ email: 'bia@kofi.test', ativo: false }, null, 2),
};

describe('tabela da auditoria', () => {
  it('ADMAUTH-44 "Ver detalhes" abre o painel com os valores de antes e depois da linha', async () => {
    const usuario = userEvent.setup();
    render(<TabelaAuditoria linhas={[LINHA, { ...LINHA, id: 'outra', ator: null, antes: null }]} />);

    await usuario.click(screen.getAllByRole('button', { name: /^Ver detalhes/ })[0] as HTMLElement);
    const painel = screen.getByRole('dialog', { name: 'Administrador desativado' });
    const blocos = within(painel).getAllByText((_, elemento) => elemento?.tagName === 'PRE');
    expect(blocos.map((bloco) => JSON.parse(bloco.textContent ?? ''))).toEqual([
      { email: 'bia@kofi.test', ativo: true },
      { email: 'bia@kofi.test', ativo: false },
    ]);
  });

  it('ADMAUTH-44 o lado sem valores diz "Sem valores."', async () => {
    const usuario = userEvent.setup();
    render(<TabelaAuditoria linhas={[{ ...LINHA, ator: null, antes: null }]} />);
    expect(screen.getByRole('cell', { name: 'Sistema' })).toBeTruthy();

    await usuario.click(screen.getByRole('button', { name: /^Ver detalhes/ }));
    const painel = screen.getByRole('dialog');
    expect(within(painel).getByText('Sem valores.')).toBeTruthy();
    expect(within(painel).getAllByText((_, elemento) => elemento?.tagName === 'PRE')).toHaveLength(1);
  });

  it('ADMAUTH-43 a falha ao carregar mostra o estado de erro e o botão busca de novo', async () => {
    const retry = vi.fn();
    render(<ErroAuditoria error={new Error('fora')} retry={retry} />);
    expect(screen.getByText('Não foi possível carregar a auditoria.')).toBeTruthy();
    await userEvent.setup().click(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(retry).toHaveBeenCalledTimes(1);
  });
});
