// @vitest-environment jsdom
import { ProvedorFeedback } from '@kofi/ui';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { responderFetch as responder } from '../../../../teste/fetch-falso';
import { ModalConvidarAdmin } from './modal-convidar-admin';

const roteador = vi.hoisted(() => ({ refresh: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => roteador }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  roteador.refresh.mockReset();
});

async function abrirEConvidar(email: string) {
  const usuario = userEvent.setup();
  render(
    <>
      <ProvedorFeedback />
      <ModalConvidarAdmin />
    </>,
  );
  await usuario.click(screen.getByRole('button', { name: 'Convidar administrador' }));
  expect(screen.getByRole('heading', { level: 2, name: 'Convidar administrador' })).toBeTruthy();
  if (email) await usuario.type(screen.getByLabelText('E-mail'), email);
  await usuario.click(screen.getByRole('button', { name: 'Enviar convite' }));
}

describe('modal "Convidar administrador"', () => {
  it('ADMAUTH-17 envia o e-mail, mostra "Convite enviado para <e-mail>." e fecha o modal', async () => {
    const espiao = responder({ email: 'nova@kofi.test' });
    await abrirEConvidar(' Nova@Kofi.test');

    expect(await screen.findByText('Convite enviado para nova@kofi.test.')).toBeTruthy();
    const [url, init] = espiao.mock.calls[0] ?? [];
    expect(url).toBe('/api/v1/admin/convites');
    expect(init?.method).toBe('POST');
    expect(JSON.parse(String(init?.body))).toEqual({ email: 'nova@kofi.test' });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(roteador.refresh).toHaveBeenCalled();
  });

  it.each([
    ['ADMAUTH-22', 'email_ja_cadastrado', 409, 'Este e-mail já tem uma conta no Kofi.'],
    ['ADMAUTH-42', 'email_nao_configurado', 503, 'O envio de e-mails não está configurado.'],
    ['ADMAUTH-49', 'falha_envio_email', 502, 'Não foi possível enviar o convite. Tente de novo em instantes.'],
  ])('%s a recusa %s mostra o texto do catálogo e mantém o modal aberto', async (_id, codigo, status, texto) => {
    responder({ erro: { codigo, mensagem: 'texto do servidor que a tela não usa' } }, status);
    await abrirEConvidar('alguem@kofi.test');

    expect(await screen.findByText(texto)).toBeTruthy();
    expect(screen.getByRole('dialog')).toBeTruthy();
  });

  it('ADMAUTH-50 e-mail fora do formato marca o campo sem chamar o servidor', async () => {
    const espiao = responder({});
    await abrirEConvidar('nao-e-email');

    expect(await screen.findByText('Informe um e-mail válido.')).toBeTruthy();
    expect(screen.getByLabelText('E-mail').getAttribute('aria-invalid')).toBe('true');
    expect(espiao).not.toHaveBeenCalled();
  });
});
