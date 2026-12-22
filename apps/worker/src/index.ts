import { criarLogger } from '@kofi/integracoes';
import { iniciarWorker } from './iniciar.js';

const logger = criarLogger('worker');

try {
  iniciarWorker(process.env);
  logger.info('worker iniciado');
} catch (erro) {
  // A mensagem de lerAmbiente cita só os nomes das variáveis (BASE-09).
  logger.fatal({ err: erro }, 'worker não iniciou');
  process.exitCode = 1;
}
