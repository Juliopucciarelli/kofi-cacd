import { formatarDataHora } from '@kofi/core';
import type { UltimaImportacaoArvoreRes } from '@kofi/contracts';
import { ultimaImportacao } from '@kofi/db';
import { garantirConcurso } from './previa-importacao-arvore';

/** A última importação da árvore do concurso, com a data já em Brasília (ARVORE-25, ARVORE-26). */
export async function ultimaImportacaoArvore(concursoId: string): Promise<UltimaImportacaoArvoreRes> {
  await garantirConcurso(concursoId);
  const importacao = await ultimaImportacao(concursoId);
  return { importacao: importacao && { ...importacao, criadaEm: formatarDataHora(importacao.criadaEm) } };
}
