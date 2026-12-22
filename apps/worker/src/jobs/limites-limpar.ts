import { limparLimitesVencidos } from '@kofi/db';
import type { PgBoss } from 'pg-boss';
import { registrarJob } from '../registrar-job.js';

const FILA_LIMITES_LIMPAR = 'limites.limpar';

/** Apaga os contadores de rate-limit vencidos, todo dia às 04h de Brasília (BASE-47, BASE-48). */
export async function agendarLimpezaDeLimites(boss: PgBoss): Promise<void> {
  await registrarJob(boss, {
    fila: FILA_LIMITES_LIMPAR,
    executar: async () => {
      await limparLimitesVencidos(new Date());
    },
  });
  await boss.schedule(FILA_LIMITES_LIMPAR, '0 4 * * *', null, { tz: 'America/Sao_Paulo' });
}
