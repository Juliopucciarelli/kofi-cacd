// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { prepararRadixNoJsdom } from '../../../../ferramentas/teste/radix-jsdom';
import { MenuConta } from '../componentes/casca/menu-conta';
import { CHAVE_TEMA } from './tema';
import { SincronizadorTema } from './use-tema';

/** O prefers-color-scheme do sistema operacional, que o teste troca com a página aberta. */
const sistema = vi.hoisted(() => ({ escuro: false, ouvintes: new Set<() => void>() }));

function trocarSistema(escuro: boolean) {
  sistema.escuro = escuro;
  act(() => {
    for (const ouvinte of sistema.ouvintes) ouvinte();
  });
}

beforeAll(prepararRadixNoJsdom);

beforeEach(() => {
  localStorage.clear();
  sistema.escuro = false;
  sistema.ouvintes.clear();
  vi.stubGlobal('matchMedia', () => ({
    get matches() {
      return sistema.escuro;
    },
    addEventListener: (_evento: string, ouvinte: () => void) => sistema.ouvintes.add(ouvinte),
    removeEventListener: (_evento: string, ouvinte: () => void) => sistema.ouvintes.delete(ouvinte),
  }));
  render(
    <>
      <MenuConta usuario={{ nome: 'Ana Souza', email: 'ana@kofi.test' }} aoSair={async () => {}} />
      <SincronizadorTema />
    </>,
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const temaDaPagina = () => ({ tema: document.documentElement.dataset.tema, colorScheme: document.documentElement.style.colorScheme });

/** Abre o menu da conta e escolhe a opção do grupo "Tema". */
async function escolherTema(rotulo: 'Claro' | 'Escuro' | 'Sistema') {
  const usuario = userEvent.setup();
  await usuario.click(screen.getByRole('button', { name: 'Menu da conta' }));
  const grupo = screen.getByRole('group', { name: 'Tema' });
  expect([...grupo.querySelectorAll('[role="menuitemradio"]')].map((opcao) => opcao.textContent)).toEqual(['Claro', 'Escuro', 'Sistema']);
  await usuario.click(screen.getByRole('menuitemradio', { name: rotulo }));
}

describe('tema escolhido no menu da conta', () => {
  it('CASCA-48 "Escuro" aplica o tema escuro à página aberta e salva a escolha no navegador', async () => {
    await escolherTema('Escuro');
    expect(temaDaPagina()).toEqual({ tema: 'escuro', colorScheme: 'dark' });
    expect(localStorage.getItem(CHAVE_TEMA)).toBe('escuro');
  });

  it('CASCA-48 "Claro" volta ao claro e salva a escolha, mesmo com o sistema escuro', async () => {
    trocarSistema(true);
    await escolherTema('Escuro');
    await escolherTema('Claro');
    expect(temaDaPagina()).toEqual({ tema: 'claro', colorScheme: 'light' });
    expect(localStorage.getItem(CHAVE_TEMA)).toBe('claro');
    // Escolha fixa não segue o sistema.
    trocarSistema(false);
    trocarSistema(true);
    expect(temaDaPagina().tema).toBe('claro');
  });

  it('CASCA-48 com "Sistema", o tema segue prefers-color-scheme também quando ele muda com a página aberta', async () => {
    await escolherTema('Escuro');
    await escolherTema('Sistema');
    expect(localStorage.getItem(CHAVE_TEMA)).toBe('sistema');
    expect(temaDaPagina()).toEqual({ tema: 'claro', colorScheme: 'light' });
    trocarSistema(true);
    expect(temaDaPagina()).toEqual({ tema: 'escuro', colorScheme: 'dark' });
    trocarSistema(false);
    expect(temaDaPagina()).toEqual({ tema: 'claro', colorScheme: 'light' });
  });

  it('CASCA-48 a opção marcada no menu é a escolha salva', async () => {
    await escolherTema('Escuro');
    const usuario = userEvent.setup();
    await usuario.click(screen.getByRole('button', { name: 'Menu da conta' }));
    expect(screen.getByRole('menuitemradio', { name: 'Escuro' }).getAttribute('aria-checked')).toBe('true');
    expect(screen.getByRole('menuitemradio', { name: 'Sistema' }).getAttribute('aria-checked')).toBe('false');
  });
});
