import { analisarCsvArvore, FILA_IMPORTAR_ASSUNTOS, lerCsvArvore, pacotesDaImportacao } from '@kofi/core';
import {
  atualizarAtlas,
  gravarImportacaoArvore,
  iniciarProcessamento,
  lerImportacao,
  listarAssuntosDoConcurso,
  marcarImportacaoFalhou,
  registrarAvancoImportacao,
} from '@kofi/db';
import type { PgBoss } from 'pg-boss';
import { type DefinicaoJob, registrarJob } from '../registrar-job.js';

export interface DadosImportarAssuntos {
  importacaoId: string;
}

/**
 * Grava a importação confirmada: valida o arquivo guardado de novo contra o banco de agora (ARVORE-28)
 * e grava as linhas novas e alteradas numa transação só (ARVORE-04 a ARVORE-07); depois do commit,
 * recalcula a `vw_atlas` (ARVORE-18, ARVORE-21). Uma importação que já saiu de "em andamento" não é
 * gravada de novo: a retentativa de uma "concluída" só refaz o Atlas.
 */
export async function importarAssuntos({ importacaoId }: DadosImportarAssuntos): Promise<void> {
  const importacao = await lerImportacao(importacaoId);
  if (importacao?.status === 'concluida') return atualizarAtlas();
  if (importacao?.status !== 'em_andamento') return;
  const leitura = lerCsvArvore(importacao.conteudo);
  if (leitura.tipo === 'recusado') throw new Error(`arquivo da importação ${importacaoId} recusado: ${leitura.motivo}`);

  const analise = analisarCsvArvore(leitura.linhas, await listarAssuntosDoConcurso(importacao.concursoId));
  await iniciarProcessamento(importacao.id, pacotesDaImportacao(analise).length);
  await gravarImportacaoArvore(importacao, analise, (processados) => registrarAvancoImportacao(importacao.id, processados));
  await atualizarAtlas();
}

/**
 * Fila assuntos.importar: 3 tentativas (a 1ª e 2 retentativas, com espera crescente a partir de 30 s),
 * 15 min cada. Esgotadas, a importação fecha como "falhou" sem nenhuma linha gravada (ARVORE-16).
 */
export const JOB_IMPORTAR_ASSUNTOS = {
  fila: FILA_IMPORTAR_ASSUNTOS,
  executar: importarAssuntos,
  aoEsgotar: ({ importacaoId }) => marcarImportacaoFalhou(importacaoId),
  retryLimit: 2,
  retryDelay: 30,
  retryBackoff: true,
  expireInSeconds: 15 * 60,
} satisfies DefinicaoJob<DadosImportarAssuntos>;

export async function registrarImportacaoDeAssuntos(boss: PgBoss): Promise<void> {
  await registrarJob(boss, JOB_IMPORTAR_ASSUNTOS);
}
