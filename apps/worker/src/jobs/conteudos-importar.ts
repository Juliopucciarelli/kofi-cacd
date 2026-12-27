import { FILA_IMPORTAR_APOSTILAS, lerConteudoGuardado, pacotesDeApostilas, validarApostilas } from '@kofi/core';
import { gravarImportacaoApostilas, lerReferenciasApostilas } from '@kofi/db';
import type { PgBoss } from 'pg-boss';
import { type DefinicaoJob, registrarJob } from '../registrar-job.js';
import { type DadosImportacao, processarImportacao, TENTATIVAS_IMPORTACAO } from './importacao.js';

/**
 * Grava a importação de apostilas confirmada: valida os arquivos guardados de novo contra o Raio X de agora
 * e grava as válidas, com o vínculo ao subtópico, numa transação só (CONTEUDO-02, CONTEUDO-08, CONTEUDO-09).
 * Uma importação que já saiu de "em andamento" não é gravada de novo.
 */
export async function importarApostilas({ importacaoId }: DadosImportacao): Promise<void> {
  await processarImportacao(importacaoId, {
    ler: lerConteudoGuardado,
    analisar: async (arquivos, concursoId) => validarApostilas(arquivos, await lerReferenciasApostilas(concursoId)),
    contarPacotes: (analise) => pacotesDeApostilas(analise.validas).length,
    gravar: gravarImportacaoApostilas,
  });
}

/** Fila conteudos.importar, com as tentativas de toda importação (CONTEUDO-13). */
export const JOB_IMPORTAR_APOSTILAS = {
  fila: FILA_IMPORTAR_APOSTILAS,
  executar: importarApostilas,
  ...TENTATIVAS_IMPORTACAO,
} satisfies DefinicaoJob<DadosImportacao>;

export async function registrarImportacaoDeApostilas(boss: PgBoss): Promise<void> {
  await registrarJob(boss, JOB_IMPORTAR_APOSTILAS);
}
