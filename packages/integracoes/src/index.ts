export {
  type ClienteEmail,
  criarClienteEmail,
  definirClienteEmail,
  FalhaEnvioEmail,
  type MensagemEmail,
  obterClienteEmail,
} from './email/cliente-email.js';
export { capturarErro, definirCapturador } from './observabilidade/capturador.js';
export { enviarJob } from './fila/enviar-job.js';
export { type Logger, criarLogger } from './observabilidade/logger.js';
export { limparBreadcrumb, limparEventoSentry, opcoesSentry } from './observabilidade/sentry.js';
