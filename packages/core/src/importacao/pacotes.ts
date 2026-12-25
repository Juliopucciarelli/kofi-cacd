/** Linhas por pacote gravado (ARVORE-25, IMPQ-04). */
const TAMANHO_PACOTE_IMPORTACAO = 500;

/** Corta as linhas em pacotes de 500, na ordem dada. */
export function emPacotes<T>(itens: readonly T[]): T[][] {
  const pacotes: T[][] = [];
  for (let inicio = 0; inicio < itens.length; inicio += TAMANHO_PACOTE_IMPORTACAO) pacotes.push(itens.slice(inicio, inicio + TAMANHO_PACOTE_IMPORTACAO));
  return pacotes;
}
