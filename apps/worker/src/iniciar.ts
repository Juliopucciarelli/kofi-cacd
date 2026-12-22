import { AmbienteWorker, lerAmbiente } from '@kofi/contracts';
import { definirCapturador, opcoesSentry } from '@kofi/integracoes';
import * as Sentry from '@sentry/node';

/**
 * Valida o ambiente (BASE-09) e liga o Sentry só quando há SENTRY_DSN (BASE-44).
 * Lança erro, citando só os nomes das variáveis, quando o ambiente é inválido.
 */
export function iniciarWorker(env: Record<string, string | undefined>): AmbienteWorker {
  const ambiente = lerAmbiente(AmbienteWorker, env);
  if (ambiente.SENTRY_DSN) {
    Sentry.init(opcoesSentry(ambiente.SENTRY_DSN));
    definirCapturador(Sentry.captureException);
  }
  return ambiente;
}
