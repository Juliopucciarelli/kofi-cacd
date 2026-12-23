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

  it('AUTH-14 motivo=sessao_outro_dispositivo mostra "Sua conta foi acessada em outro dispositivo"', () => {
    abrir('?motivo=sessao_outro_dispositivo');
    expect(screen.getByText('Sua conta foi acessada em outro dispositivo')).toBeTruthy();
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

const AVISO_GERAL = 'Não foi possível entrar com esta conta Google. Tente novamente ou use outra conta.';

describe('aviso da volta do login Google em /', () => {
  it('AUTH-06 ?error=email_nao_verificado mostra o aviso do e-mail não verificado', () => {
    const { container } = abrir('?error=email_nao_verificado');
    expect(screen.getByText('Seu e-mail ainda não foi verificado no Google. Verifique-o e tente de novo.')).toBeTruthy();
    expect(container.querySelector('[data-tipo="aviso"]')).not.toBeNull();
  });

  it('AUTH-07 ?error=account_not_linked mostra o aviso geral', () => {
    abrir('?error=account_not_linked');
    expect(screen.getByText(AVISO_GERAL)).toBeTruthy();
  });

  it('AUTH-08 ?error=conta_desativada mostra o aviso da conta desativada', () => {
    abrir('?error=conta_desativada');
    expect(screen.getByText('Sua conta está desativada. Fale com koficacd@gmail.com.')).toBeTruthy();
  });

  it.each(['access_denied', 'state_not_found', '<b>invasor</b>'])('AUTH-09 ?error=%s mostra o aviso geral, nunca o valor recebido', (erro) => {
    const { container } = abrir(`?error=${encodeURIComponent(erro)}&error_description=${encodeURIComponent('detalhe interno')}`);
    expect(screen.getByText(AVISO_GERAL)).toBeTruthy();
    expect(container.textContent).not.toContain(erro);
    expect(container.textContent).not.toContain('detalhe interno');
    expect(container.innerHTML).not.toContain('invasor');
  });
});
