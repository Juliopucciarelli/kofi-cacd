import { APOSTILAS_POR_PAGINA } from '@kofi/core';
import type { ListaApostilasReq, ListaApostilasRes } from '@kofi/contracts';
import { type Frente, listarApostilas, listarFrentes } from '@kofi/db';
import { garantirConcurso } from '../importacao/concursos';

/**
 * Uma página da lista de apostilas do concurso: 50 por página, em ordem de código, com os filtros que
 * vierem (CONTEUDO-16, CONTEUDO-17, ADMIMP-15). A busca vale a partir de 2 letras; a frente que não é do
 * concurso é ignorada (ADMIMP-16); a página além da última mostra a última.
 */
export async function listarApostilasDoAdmin(filtros: ListaApostilasReq, frentes?: readonly Frente[]): Promise<ListaApostilasRes> {
  await garantirConcurso(filtros.concursoId);
  const q = filtros.q?.trim();
  const doConcurso = frentes ?? (filtros.frente ? await listarFrentes(filtros.concursoId) : []);
  const base = {
    concursoId: filtros.concursoId,
    porPagina: APOSTILAS_POR_PAGINA,
    trilha: filtros.trilha,
    status: filtros.status,
    frenteId: doConcurso.some(({ id }) => id === filtros.frente) ? filtros.frente : undefined,
    q: q && q.length >= 2 ? q.slice(0, 100) : undefined,
  };
  const pedida = Math.max(1, filtros.pagina ?? 1);
  const primeira = await listarApostilas({ ...base, pagina: pedida });
  const totalPaginas = Math.max(1, Math.ceil(primeira.total / APOSTILAS_POR_PAGINA));
  const pagina = Math.min(pedida, totalPaginas);
  const { linhas, total } = pagina === pedida ? primeira : await listarApostilas({ ...base, pagina });
  return { linhas, pagina, totalPaginas, total };
}
