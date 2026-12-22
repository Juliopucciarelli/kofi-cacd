// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SCRIPT_TEMA } from './script-tema';
import { CHAVE_TEMA } from './tema';

/** Roda o script do <head> numa página nova, com a escolha salva e o tema do sistema dados. */
function carregarPagina({ salvo, sistemaEscuro }: { salvo: string | null; sistemaEscuro: boolean }) {
  const raiz = document.documentElement;
  delete raiz.dataset.tema;
  raiz.style.colorScheme = '';
  localStorage.clear();
  if (salvo !== null) localStorage.setItem(CHAVE_TEMA, salvo);
  vi.stubGlobal('matchMedia', (consulta: string) => ({ matches: consulta === '(prefers-color-scheme: dark)' && sistemaEscuro }));
  new Function(SCRIPT_TEMA)();
  return { tema: raiz.dataset.tema, colorScheme: raiz.style.colorScheme };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('script do tema no <head>', () => {
  it.each([
    ['escuro', false, 'escuro', 'dark'],
    ['claro', true, 'claro', 'light'],
    ['sistema', true, 'escuro', 'dark'],
    ['sistema', false, 'claro', 'light'],
  ] as const)('CASCA-49 com "%s" salvo e o sistema escuro = %s, a página abre em %s', (salvo, sistemaEscuro, tema, colorScheme) => {
    expect(carregarPagina({ salvo, sistemaEscuro })).toEqual({ tema, colorScheme });
  });

  it.each([[null], ['roxo'], ['']])('CASCA-49 sem escolha válida salva (%j), a página segue prefers-color-scheme', (salvo) => {
    expect(carregarPagina({ salvo, sistemaEscuro: true })).toEqual({ tema: 'escuro', colorScheme: 'dark' });
    expect(carregarPagina({ salvo, sistemaEscuro: false })).toEqual({ tema: 'claro', colorScheme: 'light' });
  });

  it('CASCA-49 com o localStorage bloqueado, a página segue prefers-color-scheme', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('bloqueado', 'SecurityError');
    });
    expect(carregarPagina({ salvo: 'claro', sistemaEscuro: true })).toEqual({ tema: 'escuro', colorScheme: 'dark' });
  });
});
