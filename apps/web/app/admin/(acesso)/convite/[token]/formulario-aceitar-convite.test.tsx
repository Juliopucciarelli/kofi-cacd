// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { responderFetch } from '../../../../../teste/fetch-falso';
import { FormularioAceitarConvite } from './formulario-aceitar-convite';

const roteador = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => roteador }));

const SENHA = 'senha-forte-do-convite-1';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  roteador.replace.mockReset();
});

async function preencherEEnviar(nome: string, senha: string, confirmacao: string) {
  const usuario = userEvent.setup();
  render(<FormularioAceitarConvite token="TOKEN-DO-LINK" email="nova@kofi.test" />);
  if (nome) await usuario.type(screen.getByLabelText('Nome'), nome);
  if (senha) await usuario.type(screen.getByLabelText('Senha'), senha);
  if (confirmacao) await usuario.type(screen.getByLabelText('Confirme a senha'), confirmacao);
  await usuario.click(screen.getByRole('button', { name: 'Criar conta' }));
}

describe('formulário de aceite do convite', () => {
  it('ADMAUTH-20 aceita o convite com o token no corpo, entra com a senha nova e abre /admin', async () => {
    const espiao = responderFetch({ email: 'nova@kofi.test' });
    await preencherEEnviar('Nova Admin', SENHA, SENHA);

    await waitFor(() => expect(roteador.replace).toHaveBeenCalledWith('/admin'));
    const [[urlAceite, initAceite], [urlLogin, initLogin]] = espiao.mock.calls as Array<[string, RequestInit]>;
    expect(urlAceite).toBe('/api/v1/admin/convites/aceitar');
    expect(JSON.parse(String(initAceite?.body))).toEqual({ token: 'TOKEN-DO-LINK', nome: 'Nova Admin', senha: SENHA, confirmacao: SENHA });
    expect(urlLogin).toBe('/api/auth/sign-in/email');
    expect(JSON.parse(String(initLogin?.body))).toEqual({ email: 'nova@kofi.test', password: SENHA });
  });

  it.each([
    ['nome vazio', '', SENHA, SENHA, 'Nome', 'Preencha este campo.'],
    ['senha curta', 'Ana', 'onze-caract', 'onze-caract', 'Senha', 'A senha precisa ter de 12 a 128 caracteres.'],
    ['confirmação diferente', 'Ana', SENHA, `${SENHA}x`, 'Confirme a senha', 'As senhas não conferem.'],
  ])('ADMAUTH-23 %s marca o campo sem chamar o servidor', async (_caso, nome, senha, confirmacao, rotulo, mensagem) => {
    const espiao = responderFetch({});
    await preencherEEnviar(nome, senha, confirmacao);

    expect(await screen.findByText(mensagem)).toBeTruthy();
    expect(screen.getByLabelText(rotulo).getAttribute('aria-invalid')).toBe('true');
    expect(espiao).not.toHaveBeenCalled();
  });

  it('ADMAUTH-48 convite que deixou de valer no envio mostra a mensagem e tira o formulário', async () => {
    responderFetch({ erro: { codigo: 'convite_invalido', mensagem: 'texto do servidor' } }, 410);
    await preencherEEnviar('Ana', SENHA, SENHA);

    expect(await screen.findByText('Este convite não vale mais. Peça um novo convite a um administrador.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Criar conta' })).toBeNull();
    expect(roteador.replace).not.toHaveBeenCalled();
  });
});
