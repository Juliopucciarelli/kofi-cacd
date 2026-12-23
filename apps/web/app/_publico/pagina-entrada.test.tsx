// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import PaginaInicial from '../page';

vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams('') }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('página de entrada /', () => {
  it('AUTH-01 mostra o título, o texto, o botão do Google e, abaixo dele, o aviso legal com os links de Termos e Privacidade', () => {
    const { container } = render(<PaginaInicial />);

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Entre na sua conta');
    expect(
      screen.getByText('Sem cobrança no cadastro: explore gratuitamente a plataforma por dentro e só assine quando quiser destravar os módulos completos.'),
    ).toBeTruthy();
    const botao = screen.getByRole('button', { name: 'Entrar Grátis com Google' });

    const aviso = screen.getByText((_, elemento) => elemento?.tagName === 'P' && elemento.textContent?.startsWith('Ao continuar') === true);
    expect(aviso.textContent).toBe('Ao continuar, você concorda com nossos Termos de Uso e Política de Privacidade');
    expect(within(aviso).getByRole('link', { name: 'Termos de Uso' }).getAttribute('href')).toBe('/termos');
    expect(within(aviso).getByRole('link', { name: 'Política de Privacidade' }).getAttribute('href')).toBe('/privacidade');
    // "Logo abaixo do botão": o aviso é o elemento seguinte ao botão.
    expect(botao.nextElementSibling).toBe(aviso);

    const rodape = container.querySelector('footer');
    expect(rodape).not.toBeNull();
    const links = within(rodape as HTMLElement)
      .getAllByRole('link')
      .map((link) => [link.textContent, link.getAttribute('href')]);
    expect(links).toEqual([
      ['Termos de Uso', '/termos'],
      ['Política de Privacidade', '/privacidade'],
      ['Política de Reembolso', '/reembolso'],
    ]);
  });

  it('AUTH-02 clicar no botão pede o login social do Google e deixa o botão carregando', async () => {
    const corpos: unknown[] = [];
    // A resposta não chega: o caso olha o pedido e o botão enquanto ele está no ar.
    vi.stubGlobal('fetch', (url: string, init: RequestInit) => {
      corpos.push({ url, corpo: JSON.parse(String(init.body)) });
      return new Promise<Response>(() => {});
    });
    render(<PaginaInicial />);

    fireEvent.click(screen.getByRole('button', { name: 'Entrar Grátis com Google' }));

    expect(corpos).toEqual([{ url: '/api/auth/sign-in/social', corpo: { provider: 'google', callbackURL: '/inicio', errorCallbackURL: '/' } }]);
    const botao = await screen.findByRole('button', { name: 'Entrar Grátis com Google', busy: true });
    expect((botao as HTMLButtonElement).disabled).toBe(true);
  });
});
