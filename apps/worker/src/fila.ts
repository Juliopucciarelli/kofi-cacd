import { encerrarPrisma } from '@kofi/db';
import { PgBoss } from 'pg-boss';
import { registrarImportacaoDeApostilas } from './jobs/conteudos-importar.js';
import { agendarLimpezaDeLimites } from './jobs/limites-limpar.js';
import { registrarImportacaoDeQuestoes } from './jobs/questoes-importar.js';
import { registrarImportacaoDoRaioX } from './jobs/raiox-importar.js';
import { logger } from './log.js';

const ESPERA_DESLIGAMENTO_MS = 30_000;

export interface Fila {
  boss: PgBoss;
  /** Para de pegar jobs novos, espera os ativos por até 30 s e fecha as conexões (BASE-50). */
  parar: () => Promise<void>;
}

/** Sobe o pg-boss (cria ou atualiza o schema pgboss) e agenda os jobs (BASE-48). */
export async function iniciarFila(databaseUrl: string): Promise<Fila> {
  const boss = new PgBoss(databaseUrl);
  boss.on('error', (erro) => logger.error({ err: erro }, 'erro no pg-boss'));
  await boss.start();
  await agendarLimpezaDeLimites(boss);
  await registrarImportacaoDoRaioX(boss);
  await registrarImportacaoDeQuestoes(boss);
  await registrarImportacaoDeApostilas(boss);
  return {
    boss,
    parar: async () => {
      await boss.stop({ graceful: true, timeout: ESPERA_DESLIGAMENTO_MS });
      await encerrarPrisma();
    },
  };
}

interface Processo {
  once(sinal: 'SIGTERM' | 'SIGINT', fn: () => void): unknown;
  exit(codigo: number): void;
}

/** SIGTERM e SIGINT param a fila e saem com código 0 (BASE-50). */
export function instalarDesligamento(processo: Processo, parar: () => Promise<void>): void {
  const desligar = () => {
    logger.info('desligando o worker');
    void parar().finally(() => processo.exit(0));
  };
  processo.once('SIGTERM', desligar);
  processo.once('SIGINT', desligar);
}
