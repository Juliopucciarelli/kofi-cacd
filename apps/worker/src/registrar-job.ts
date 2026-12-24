import { capturarErro } from '@kofi/integracoes';
import type { PgBoss } from 'pg-boss';
import { logger } from './log.js';

export interface DefinicaoJob<T> {
  fila: string;
  executar: (dados: T) => Promise<void>;
  /** Chamado uma vez, quando a última tentativa falha, antes de o job ficar como falho. */
  aoEsgotar?: (dados: T) => Promise<void>;
  retryLimit?: number;
  retryDelay?: number;
  retryBackoff?: boolean;
  /** Tempo máximo de cada tentativa; o padrão do pg-boss é 15 minutos. */
  expireInSeconds?: number;
}

/**
 * Cria a fila e o worker dela. Quando o job falha na última tentativa, o erro vai ao Sentry e o
 * log leva só a fila e o id do job, nunca os dados (BASE-49). O erro é relançado para o pg-boss
 * marcar o job como falho.
 */
export async function registrarJob<T extends object>(boss: PgBoss, definicao: DefinicaoJob<T>): Promise<void> {
  const { fila, executar, aoEsgotar, retryLimit = 2, retryDelay = 30, retryBackoff = true, expireInSeconds } = definicao;
  await boss.createQueue(fila, { retryLimit, retryDelay, retryBackoff, ...(expireInSeconds === undefined ? {} : { expireInSeconds }) });
  await boss.work<T, unknown, { includeMetadata: true }>(fila, { includeMetadata: true }, async (jobs) => {
    for (const job of jobs) {
      try {
        await executar(job.data);
      } catch (erro) {
        if (job.retryCount >= job.retryLimit) {
          capturarErro(erro, { fila, jobId: job.id });
          logger.error({ fila, jobId: job.id }, 'job falhou depois das retentativas');
          await aoEsgotar?.(job.data);
        }
        throw erro;
      }
    }
  });
}
