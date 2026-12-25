import { analisarCsvRaioX, FILA_IMPORTAR_RAIOX, lerCsvRaioX, pacotesDaImportacao } from '@kofi/core';
import { atualizarAtlas, gravarImportacaoRaioX, listarAssuntosDoConcurso } from '@kofi/db';
import type { PgBoss } from 'pg-boss';
import { type DefinicaoJob, registrarJob } from '../registrar-job.js';
import { type DadosImportacao, processarImportacao, TENTATIVAS_IMPORTACAO } from './importacao.js';

export type DadosImportarRaioX = DadosImportacao;

/**
 * Grava a importação confirmada: valida o arquivo guardado de novo contra o banco de agora (ARVORE-28)
 * e grava as linhas novas e alteradas numa transação só (ARVORE-04 a ARVORE-07); depois do commit,
 * recalcula a `vw_atlas` (ARVORE-18, ARVORE-21). Uma importação que já saiu de "em andamento" não é
 * gravada de novo: a retentativa de uma "concluída" só refaz o Atlas.
 */
export async function importarRaioX({ importacaoId }: DadosImportarRaioX): Promise<void> {
  const resultado = await processarImportacao(importacaoId, {
    ler: lerCsvRaioX,
    analisar: async (linhas, concursoId) => analisarCsvRaioX(linhas, await listarAssuntosDoConcurso(concursoId)),
    contarPacotes: (analise) => pacotesDaImportacao(analise).length,
    gravar: gravarImportacaoRaioX,
  });
  if (resultado !== 'ignorada') await atualizarAtlas();
}

/** Fila raiox.importar, com as tentativas de toda importação (ARVORE-16). */
export const JOB_IMPORTAR_RAIOX = {
  fila: FILA_IMPORTAR_RAIOX,
  executar: importarRaioX,
  ...TENTATIVAS_IMPORTACAO,
} satisfies DefinicaoJob<DadosImportarRaioX>;

export async function registrarImportacaoDoRaioX(boss: PgBoss): Promise<void> {
  await registrarJob(boss, JOB_IMPORTAR_RAIOX);
}
