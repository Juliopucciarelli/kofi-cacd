/** Linhas por pacote gravado (ARVORE-25, IMPQ-04). */
const TAMANHO_PACOTE_IMPORTACAO = 500;

/** Corta os itens em pacotes do tamanho dado (500 por padrão), na ordem dada. */
export function emPacotes<T>(itens: readonly T[], tamanho = TAMANHO_PACOTE_IMPORTACAO): T[][] {
  const pacotes: T[][] = [];
  for (let inicio = 0; inicio < itens.length; inicio += tamanho) pacotes.push(itens.slice(inicio, inicio + tamanho));
  return pacotes;
}
