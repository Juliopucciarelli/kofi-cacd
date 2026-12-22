// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import PaginaInicial from '../page';

const busca = vi.hoisted(() => ({ valor: '' }));
vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams(busca.valor) }));

afterEach(cleanup);

function abrir(query: string) {
  busca.valor = query;
  return render(<PaginaInicial />);
}

describe('motivo em /', () => {
  it('CASCA-45 motivo=nao_autenticado mostra o Aviso "Entre na sua conta para continuar."', () => {
    const { container } = abrir('?motivo=nao_autenticado');
    expect(screen.getByText('Entre na sua conta para continuar.')).toBeTruthy();
    expect(container.querySelector('[data-tipo="informacao"]')).not.toBeNull();
  });

  it('CASCA-45 outra chave do catálogo mostra o texto dela', () => {
    abrir('?motivo=sem_permissao');
    expect(screen.getByText('Você não tem acesso a esta área.')).toBeTruthy();
  });

  it.each(['<b>invasor</b>', 'qualquer_coisa', 'constructor'])('CASCA-45 motivo fora do catálogo (%s) não mostra Aviso nem o valor', (motivo) => {
    const { container } = abrir(`?motivo=${encodeURIComponent(motivo)}`);
    expect(container.querySelector('[data-tipo]')).toBeNull();
    expect(container.textContent).not.toContain(motivo);
    expect(container.innerHTML).not.toContain('invasor');
  });

  it('CASCA-45 sem motivo não mostra Aviso', () => {
    const { container } = abrir('');
    expect(container.querySelector('[data-tipo]')).toBeNull();
  });
});
