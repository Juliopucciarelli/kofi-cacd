import type { ChaveNavegacao } from './itens';

/** Páginas abertas a quem não entrou. O resto é área logada (negação por padrão). */
export const ROTAS_PUBLICAS: readonly string[] = ['/'];

/** Lista única do que já tem tela. Cada feature acrescenta a sua chave aqui (CASCA-08, CASCA-14). */
export const DISPONIVEIS: ReadonlySet<ChaveNavegacao> = new Set(['inicio']);

/** Só o que está disponível aparece no menu e na barra superior. */
export function visiveis<T extends { chave: ChaveNavegacao }>(lista: readonly T[], disponiveis = DISPONIVEIS): T[] {
  return lista.filter((item) => disponiveis.has(item.chave));
}
