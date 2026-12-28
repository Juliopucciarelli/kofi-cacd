import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import type { ReactNode } from 'react';
import { ProvedorDados } from '../cliente/provedor-dados';
import { usarCabecalhos } from './cabecalhos-falsos';
import { cabecalhosCom, renderizarLayout } from './paginas';

type Pagina = (props: { searchParams: Promise<Record<string, string>> }) => Promise<ReactNode>;

/** O HTML da página de importação aberta com o cookie (sem cookie, como visitante) e a busca dados, ou o redirect. */
export function abrirPaginaDeImportacao(pagina: Pagina, cookie?: string, busca: Record<string, string> = {}) {
  usarCabecalhos(cabecalhosCom(cookie));
  return renderizarLayout(async () => (
    <NuqsTestingAdapter searchParams={busca}>
      <ProvedorDados>{await pagina({ searchParams: Promise.resolve(busca) })}</ProvedorDados>
    </NuqsTestingAdapter>
  ));
}

/**
 * A página de importação aberta no navegador (jsdom) com o cookie e a busca dados, depois do clique em
 * "Importar": devolve o modal (ADMIMP-02, ADMIMP-07, ADMIMP-08). Pede `// @vitest-environment jsdom`.
 */
export async function abrirModalDeImportacao(pagina: Pagina, cookie: string, busca: Record<string, string> = {}): Promise<HTMLElement> {
  cleanup();
  usarCabecalhos(cabecalhosCom(cookie));
  const elemento = await pagina({ searchParams: Promise.resolve(busca) });
  render(
    <NuqsTestingAdapter searchParams={busca}>
      <ProvedorDados>{elemento}</ProvedorDados>
    </NuqsTestingAdapter>,
  );
  await userEvent.click(screen.getByRole('button', { name: 'Importar' }));
  return screen.findByRole('dialog');
}

/** O total mostrado ao lado do rótulo, na lista de totais. */
export function totalNaPagina(html: string, rotulo: string): string | undefined {
  return new RegExp(`<dt[^>]*>${rotulo}</dt><dd[^>]*>(\\d+)</dd>`).exec(html)?.[1];
}
