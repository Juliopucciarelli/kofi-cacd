import { iniciarFila, instalarDesligamento } from './fila.js';
import { iniciarWorker } from './iniciar.js';
import { logger } from './log.js';

try {
  const ambiente = iniciarWorker(process.env);
  const fila = await iniciarFila(ambiente.DATABASE_URL);
  instalarDesligamento(process, fila.parar);
  logger.info('worker iniciado');
} catch (erro) {
  // A mensagem de lerAmbiente cita só os nomes das variáveis (BASE-09).
  logger.fatal({ err: erro }, 'worker não iniciou');
  process.exitCode = 1;
}
