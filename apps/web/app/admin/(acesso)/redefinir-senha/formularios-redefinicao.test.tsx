// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { responderFetch } from '../../../../teste/fetch-falso';
import { esperarCampoRecusado } from '../../../../teste/formulario';
import { FormularioNovaSenha } from './formulario-nova-senha';
import { FormularioPedirRedefinicao } from './formulario-pedir-redefinicao';

const roteador = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => roteador }));

const NOVA = 'senha-nova-do-admin-456';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  roteador.replace.mockReset();
});

describe('pedir o link de redefinição', () => {
  it('ADMAUTH-24 depois do envio mostra "Se este e-mail for de um administrador, enviamos um link para redefinir a senha."', async () => {
    const espiao = responderFetch({ status: true, message: 'texto do Better Auth' });
    const usuario = userEvent.setup();
    render(<FormularioPedirRedefinicao />);

    await usuario.type(screen.getByLabelText('E-mail'), ' Quem@Kofi.test');
    await usuario.click(screen.getByRole('button', { name: 'Enviar link' }));

    expect(await screen.findByText('Se este e-mail for de um administrador, enviamos um link para redefinir a senha.')).toBeTruthy();
    const [url, init] = espiao.mock.calls[0] ?? [];
    expect(url).toBe('/api/auth/request-password-reset');
    expect(JSON.parse(String(init?.body))).toEqual({ email: 'quem@kofi.test', redirectTo: '/admin/redefinir-senha' });
  });

  it('ADMAUTH-29 o 429 mostra a mensagem de limite', async () => {
    responderFetch({ erro: { codigo: 'limite_excedido', mensagem: 'x' } }, 429);
    const usuario = userEvent.setup();
    render(<FormularioPedirRedefinicao />);

    await usuario.type(screen.getByLabelText('E-mail'), 'quem@kofi.test');
    await usuario.click(screen.getByRole('button', { name: 'Enviar link' }));

    expect(await screen.findByText('Muitas tentativas. Aguarde um instante e tente novamente.')).toBeTruthy();
  });
});

describe('senha nova pelo link', () => {
  async function trocar(senha: string, confirmacao: string) {
    const usuario = userEvent.setup();
    render(<FormularioNovaSenha token="TOKEN-DO-LINK" />);
    await usuario.type(screen.getByLabelText('Senha nova'), senha);
    await usuario.type(screen.getByLabelText('Confirme a senha nova'), confirmacao);
    await usuario.click(screen.getByRole('button', { name: 'Salvar senha nova' }));
  }

  it('ADMAUTH-27 envia a senha nova com o token e abre /admin/entrar com o aviso de senha redefinida', async () => {
    const espiao = responderFetch({ status: true });
    await trocar(NOVA, NOVA);

    await waitFor(() => expect(roteador.replace).toHaveBeenCalledWith('/admin/entrar?redefinida=1'));
    const [url, init] = espiao.mock.calls[0] ?? [];
    expect(url).toBe('/api/auth/reset-password');
    expect(JSON.parse(String(init?.body))).toEqual({ newPassword: NOVA, token: 'TOKEN-DO-LINK' });
  });

  it.each([
    ['senha curta', 'onze-caract', 'onze-caract', 'Senha nova', 'A senha precisa ter de 12 a 128 caracteres.'],
    ['confirmação diferente', NOVA, `${NOVA}x`, 'Confirme a senha nova', 'As senhas não conferem.'],
  ])('ADMAUTH-27 %s marca o campo sem chamar o servidor', async (_caso, senha, confirmacao, rotulo, mensagem) => {
    const espiao = responderFetch({});
    await trocar(senha, confirmacao);
    await esperarCampoRecusado(rotulo, mensagem, espiao);
  });

  it('ADMAUTH-28 link que não vale mais mostra o aviso e tira o formulário', async () => {
    responderFetch({ erro: { codigo: 'link_invalido', mensagem: 'x' } }, 410);
    await trocar(NOVA, NOVA);

    expect(await screen.findByText('Este link não vale mais. Peça um novo na tela de login.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Salvar senha nova' })).toBeNull();
    expect(roteador.replace).not.toHaveBeenCalled();
  });
});
