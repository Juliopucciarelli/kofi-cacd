import { AmbienteWeb, lerAmbiente } from '@kofi/contracts';
import { definirCapturador, opcoesSentry } from '@kofi/integracoes';
import * as Sentry from '@sentry/nextjs';

/**
 * Chamado pelo `register` do instrumentation.ts, no runtime Node e no Edge (o pacote
 * @sentry/nextjs escolhe o SDK de cada runtime). Valida o ambiente (BASE-09) e liga o
 * Sentry só quando há SENTRY_DSN (BASE-44).
 */
export function iniciarObservabilidade(env: Record<string, string | undefined>): AmbienteWeb {
  const ambiente = lerAmbiente(AmbienteWeb, env);
  if (ambiente.SENTRY_DSN) {
    Sentry.init(opcoesSentry(ambiente.SENTRY_DSN));
    definirCapturador(Sentry.captureException);
  }
  return ambiente;
}
