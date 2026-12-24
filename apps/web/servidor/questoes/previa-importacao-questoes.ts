import { analisarCsvQuestoes, lerCsvQuestoes } from '@kofi/core';
import type { ImportacaoReq, PreviaImportacaoQuestoesRes } from '@kofi/contracts';
import { listarQuestoesDoConcurso } from '@kofi/db';
import { garantirConcurso } from '../importacao/concursos';

/** Prévia da importação de questões: lê o CSV e compara com o banco, só com leituras (IMPQ-03, IMPQ-15). */
export async function previaImportacaoQuestoes({ concursoId, conteudo }: Pick<ImportacaoReq, 'concursoId' | 'conteudo'>): Promise<PreviaImportacaoQuestoesRes> {
  await garantirConcurso(concursoId);
  const leitura = lerCsvQuestoes(conteudo);
  if (leitura.tipo === 'recusado') return leitura;

  const analise = analisarCsvQuestoes(leitura.linhas, await listarQuestoesDoConcurso(concursoId));
  return { tipo: 'previa', novas: analise.novas };
}
