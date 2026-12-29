import { QUESTOES_POR_PAGINA } from '@kofi/core';
import type { ListaQuestoesReq, ListaQuestoesRes } from '@kofi/contracts';
import { type Frente, listarFrentes, listarQuestoes } from '@kofi/db';
import { garantirConcurso } from '../importacao/concursos';
import { paginaLimitada } from '../listas/pagina-limitada';

/**
 * Uma página da lista de questões do concurso: 50 por página, em ordem de código, com os filtros que vierem
 * (ARVORE-40). A busca vale a partir de 2 letras; a frente que não é do concurso é ignorada; a página além
 * da última mostra a última.
 */
export async function listarQuestoesDoAdmin(filtros: ListaQuestoesReq, frentes?: readonly Frente[]): Promise<ListaQuestoesRes> {
  await garantirConcurso(filtros.concursoId);
  const doConcurso = frentes ?? (filtros.frente ? await listarFrentes(filtros.concursoId) : []);
  const base = {
    concursoId: filtros.concursoId,
    porPagina: QUESTOES_POR_PAGINA,
    tipo: filtros.tipo,
    ativa: filtros.situacao === undefined ? undefined : filtros.situacao === 'ativa',
    frenteId: doConcurso.some(({ id }) => id === filtros.frente) ? filtros.frente : undefined,
    q: filtros.q,
  };
  return paginaLimitada(filtros.pagina, QUESTOES_POR_PAGINA, (pagina) => listarQuestoes({ ...base, pagina }));
}
