import { SUGESTOES_DE_SUBTOPICO } from '@kofi/core';
import type { BuscaSubtopicosReq, SubtopicosRes } from '@kofi/contracts';
import { buscarSubtopicos } from '@kofi/db';

/**
 * As sugestões do campo "Subtópico" da "Nova apostila": até 20 subtópicos do concurso, em ordem de código,
 * da frente escolhida (ou de todas) e com o texto digitado; concurso que não existe dá lista vazia (ADMIMP-11).
 */
export async function buscarSubtopicosDoAdmin({ concursoId, frenteId, q }: BuscaSubtopicosReq): Promise<SubtopicosRes> {
  return { itens: await buscarSubtopicos({ concursoId, frenteId, q: q || undefined, limite: SUGESTOES_DE_SUBTOPICO }) };
}
