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

/** O total mostrado ao lado do rótulo, na lista de totais. */
export function totalNaPagina(html: string, rotulo: string): string | undefined {
  return new RegExp(`<dt[^>]*>${rotulo}</dt><dd[^>]*>(\\d+)</dd>`).exec(html)?.[1];
}
