import { analisarCsvQuestoes, lerCsvQuestoes } from '@kofi/core';
import type { ImportacaoReq, PreviaImportacaoQuestoesRes } from '@kofi/contracts';
import { lerReferenciasImportacao, listarQuestoesDoConcurso } from '@kofi/db';
import { garantirConcurso } from '../importacao/concursos';

/** Prévia da importação de questões: lê o CSV e compara com o banco, só com leituras (IMPQ-02, IMPQ-03, IMPQ-15). */
export async function previaImportacaoQuestoes({ concursoId, conteudo }: Pick<ImportacaoReq, 'concursoId' | 'conteudo'>): Promise<PreviaImportacaoQuestoesRes> {
  await garantirConcurso(concursoId);
  const leitura = lerCsvQuestoes(conteudo);
  if (leitura.tipo === 'recusado') return leitura;

  const [referencias, existentes] = await Promise.all([lerReferenciasImportacao(concursoId), listarQuestoesDoConcurso(concursoId)]);
  const analise = analisarCsvQuestoes(leitura.linhas, existentes, referencias);
  return {
    tipo: 'previa',
    novas: analise.novas.length,
    alteradas: analise.alteradas.length,
    iguais: analise.iguais,
    ausentes: analise.ausentes,
    gabaritosTrocados: analise.gabaritosTrocados,
    porTipo: analise.porTipo,
    porOrigem: analise.porOrigem,
    recusadas: analise.recusadas,
  };
}
