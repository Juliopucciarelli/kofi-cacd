import { formatarDataHora } from '@kofi/core';
import type { UltimaImportacaoRaioXRes } from '@kofi/contracts';
import { ultimaImportacao } from '@kofi/db';
import { garantirConcurso } from './previa-importacao-raiox';

/** A última importação do Raio X do concurso, com a data já em Brasília (ARVORE-25, ARVORE-26). */
export async function ultimaImportacaoRaioX(concursoId: string): Promise<UltimaImportacaoRaioXRes> {
  await garantirConcurso(concursoId);
  const importacao = await ultimaImportacao(concursoId);
  return { importacao: importacao && { ...importacao, criadaEm: formatarDataHora(importacao.criadaEm) } };
}
