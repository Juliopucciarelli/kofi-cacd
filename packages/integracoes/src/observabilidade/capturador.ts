// Cada app define aqui o captureException do SDK do Sentry que ele iniciou. Sem SENTRY_DSN
// nada é definido e capturarErro não faz nada (BASE-44).
type Capturador = (erro: unknown, contexto?: { extra?: Record<string, unknown> }) => unknown;

let capturador: Capturador | undefined;

export function definirCapturador(fn: Capturador): void {
  capturador = fn;
}

export function capturarErro(erro: unknown, contexto?: Record<string, unknown>): void {
  capturador?.(erro, contexto ? { extra: contexto } : undefined);
}
