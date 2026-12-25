import { formatarDataHora } from '@kofi/core';
import type { UltimaImportacaoRes } from '@kofi/contracts';
import { ultimaImportacao } from '@kofi/db';
import { garantirConcurso } from './concursos';

/** A última importação do tipo no concurso, com a data já em Brasília (ARVORE-25, ARVORE-26, IMPQ-18, IMPQ-19). */
export async function ultimaImportacaoDoTipo(concursoId: string, tipo: 'assuntos' | 'questoes'): Promise<UltimaImportacaoRes> {
  await garantirConcurso(concursoId);
  const importacao = await ultimaImportacao(concursoId, tipo);
  return { importacao: importacao && { ...importacao, criadaEm: formatarDataHora(importacao.criadaEm) } };
}
