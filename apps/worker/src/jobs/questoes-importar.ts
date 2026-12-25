import { analisarCsvQuestoes, FILA_IMPORTAR_QUESTOES, lerCsvQuestoes, pacotesDeQuestoes } from '@kofi/core';
import { gravarImportacaoQuestoes, lerReferenciasImportacao, listarQuestoesDoConcurso } from '@kofi/db';
import type { PgBoss } from 'pg-boss';
import { type DefinicaoJob, registrarJob } from '../registrar-job.js';
import { type DadosImportacao, processarImportacao, TENTATIVAS_IMPORTACAO } from './importacao.js';

/**
 * Grava a importação de questões confirmada: valida o arquivo guardado de novo contra o banco de agora
 * (IMPQ-21) e grava as questões novas e alteradas, com os subtópicos, numa transação só (IMPQ-04, IMPQ-05,
 * IMPQ-07, IMPQ-11, IMPQ-27). Uma importação que já saiu de "em andamento" não é gravada de novo.
 */
export async function importarQuestoes({ importacaoId }: DadosImportacao): Promise<void> {
  await processarImportacao(importacaoId, {
    ler: lerCsvQuestoes,
    analisar: async (linhas, concursoId) => {
      const [referencias, existentes] = await Promise.all([lerReferenciasImportacao(concursoId), listarQuestoesDoConcurso(concursoId)]);
      return analisarCsvQuestoes(linhas, existentes, referencias);
    },
    contarPacotes: (analise) => pacotesDeQuestoes(analise).length,
    gravar: gravarImportacaoQuestoes,
  });
}

/** Fila questoes.importar, com as tentativas de toda importação (IMPQ-16). */
export const JOB_IMPORTAR_QUESTOES = {
  fila: FILA_IMPORTAR_QUESTOES,
  executar: importarQuestoes,
  ...TENTATIVAS_IMPORTACAO,
} satisfies DefinicaoJob<DadosImportacao>;

export async function registrarImportacaoDeQuestoes(boss: PgBoss): Promise<void> {
  await registrarJob(boss, JOB_IMPORTAR_QUESTOES);
}
