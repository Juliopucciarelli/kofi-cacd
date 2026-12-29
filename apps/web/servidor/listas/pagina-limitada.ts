/**
 * A página pedida de uma lista do Admin, com o total de páginas; a página além da última mostra a última
 * (CONTEUDO-16, ARVORE-40). `buscar` lê uma página e o total com os mesmos filtros.
 */
export async function paginaLimitada<T>(
  paginaPedida: number | undefined,
  porPagina: number,
  buscar: (pagina: number) => Promise<{ linhas: T[]; total: number }>,
): Promise<{ linhas: T[]; pagina: number; totalPaginas: number; total: number }> {
  const pedida = Math.max(1, paginaPedida ?? 1);
  const primeira = await buscar(pedida);
  const totalPaginas = Math.max(1, Math.ceil(primeira.total / porPagina));
  const pagina = Math.min(pedida, totalPaginas);
  const { linhas, total } = pagina === pedida ? primeira : await buscar(pagina);
  return { linhas, pagina, totalPaginas, total };
}
