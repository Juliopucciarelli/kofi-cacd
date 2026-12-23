'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { aplicarTema, CHAVE_TEMA, CONSULTA_ESCURO, lerPreferencia, type PreferenciaTema, resolverTema } from './tema.js';

// A escolha vive no localStorage; `emMemoria` cobre o navegador que bloqueia o armazenamento.
const ouvintes = new Set<() => void>();
let emMemoria: PreferenciaTema | undefined;

function lerEscolha(): PreferenciaTema {
  try {
    return lerPreferencia(localStorage.getItem(CHAVE_TEMA));
  } catch {
    return emMemoria ?? 'sistema';
  }
}

function assinar(avisar: () => void): () => void {
  ouvintes.add(avisar);
  // Outra aba que troca o tema também vale aqui.
  window.addEventListener('storage', avisar);
  return () => {
    ouvintes.delete(avisar);
    window.removeEventListener('storage', avisar);
  };
}

function escolher(preferencia: PreferenciaTema): void {
  try {
    localStorage.setItem(CHAVE_TEMA, preferencia);
  } catch {
    // Sem armazenamento: a escolha vale até fechar a página.
    emMemoria = preferencia;
  }
  for (const avisar of ouvintes) avisar();
}

/** A escolha de tema e como trocá-la. No servidor e na hidratação vale "sistema"; o script do <head> já pintou certo. */
export function useTema(): { preferencia: PreferenciaTema; escolher: (preferencia: PreferenciaTema) => void } {
  const preferencia = useSyncExternalStore(assinar, lerEscolha, () => 'sistema' as const);
  return { preferencia, escolher };
}

/** Aplica a escolha à página aberta, sem recarregar; em "sistema", segue o sistema operacional quando ele muda (CASCA-48). */
export function SincronizadorTema(): null {
  const { preferencia } = useTema();
  useEffect(() => {
    const consulta = matchMedia(CONSULTA_ESCURO);
    const aplicar = () => aplicarTema(document.documentElement, resolverTema(preferencia, consulta.matches));
    aplicar();
    if (preferencia !== 'sistema') return undefined;
    consulta.addEventListener('change', aplicar);
    return () => consulta.removeEventListener('change', aplicar);
  }, [preferencia]);
  return null;
}
