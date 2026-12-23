// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FormularioEntrar } from './formulario-entrar';

const roteador = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => roteador }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  roteador.replace.mockReset();
});

function responder(corpo: unknown, status = 200) {
  const espiao = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(async () => Response.json(corpo, { status }));
  vi.stubGlobal('fetch', espiao);
  return espiao;
}

async function preencherEEnviar(email: string, senha: string) {
  const usuario = userEvent.setup();
  await usuario.type(screen.getByLabelText('E-mail'), email);
  await usuario.type(screen.getByLabelText('Senha'), senha);
  await usuario.click(screen.getByRole('button', { name: 'Entrar' }));
}

describe('formulário de login do Admin', () => {
  it('ADMAUTH-13 enviar com e-mail e senha vazios marca os dois campos com "Preencha este campo." sem chamar o servidor', async () => {
    const espiao = responder({});
    render(<FormularioEntrar />);

    await userEvent.setup().click(screen.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findAllByText('Preencha este campo.')).toHaveLength(2);
    expect(screen.getByLabelText('E-mail').getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByLabelText('Senha').getAttribute('aria-invalid')).toBe('true');
    expect(espiao).not.toHaveBeenCalled();
  });

  it('ADMAUTH-02 e-mail e senha corretos vão ao login do Better Auth e abrem /admin', async () => {
    const espiao = responder({ redirect: false, token: 'x', user: {} });
    render(<FormularioEntrar />);

    await preencherEEnviar(' Bia@Kofi.Test ', 'senha-forte-do-admin-123');

    await waitFor(() => expect(roteador.replace).toHaveBeenCalledWith('/admin'));
    const [url, init] = espiao.mock.calls[0] ?? [];
    expect(url).toBe('/api/auth/sign-in/email');
    expect(init?.method).toBe('POST');
    expect(JSON.parse(String(init?.body))).toEqual({ email: 'bia@kofi.test', password: 'senha-forte-do-admin-123' });
  });

  it('ADMAUTH-03 credencial errada mostra "E-mail ou senha incorretos." e fica na tela', async () => {
    responder({ erro: { codigo: 'credenciais_invalidas', mensagem: 'E-mail ou senha incorretos.' } }, 401);
    render(<FormularioEntrar />);

    await preencherEEnviar('bia@kofi.test', 'senha-errada-qualquer');

    expect(await screen.findByText('E-mail ou senha incorretos.')).toBeTruthy();
    expect(roteador.replace).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Entrar' })).toBeTruthy();
  });

  it('ADMAUTH-14 durante o envio o botão fica desabilitado e mostra "Entrando…"', async () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>(() => undefined)));
    render(<FormularioEntrar />);

    await preencherEEnviar('bia@kofi.test', 'senha-forte-do-admin-123');

    const botao = await screen.findByRole('button', { name: 'Entrando…' });
    expect((botao as HTMLButtonElement).disabled).toBe(true);
    expect(botao.getAttribute('aria-busy')).toBe('true');
  });

  it('ADMAUTH-15 o link "Esqueci a senha" abre /admin/redefinir-senha', () => {
    render(<FormularioEntrar />);
    expect(screen.getByRole('link', { name: 'Esqueci a senha' }).getAttribute('href')).toBe('/admin/redefinir-senha');
  });
});
