import { NextRequest } from 'next/server';
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ProvedorDados } from '../cliente/provedor-dados';
import { proxy } from '../proxy';

/** Cabeçalhos de uma requisição de página: o cookie da sessão e outros que o caso queira. */
export function cabecalhosCom(cookie?: string, outros: Record<string, string> = {}): Headers {
  return new Headers({ ...outros, ...(cookie ? { cookie } : {}) });
}

/** O que o proxy faz com um GET da página, com os cabeçalhos dados. */
export function pedirPagina(caminho: string, cabecalhos: Headers) {
  return proxy(new NextRequest(`http://localhost:3000${caminho}`, { headers: cabecalhos }));
}

/**
 * Renderiza a árvore de um layout no servidor; devolve o HTML ou o destino do redirect. A árvore fica dentro
 * do `ProvedorDados`, como o layout raiz põe toda página.
 */
export async function renderizarLayout(montar: () => Promise<ReactElement>): Promise<{ html: string } | { redirect: string }> {
  try {
    return { html: renderToStaticMarkup(createElement(ProvedorDados, null, await montar())) };
  } catch (erro) {
    // O redirect do Next lança um erro com o destino no digest: NEXT_REDIRECT;<tipo>;<url>;<status>;
    const digest = (erro as { digest?: string }).digest ?? '';
    if (!digest.startsWith('NEXT_REDIRECT;')) throw erro;
    return { redirect: digest.split(';')[2] ?? '' };
  }
}
