import { capturarErro } from '@kofi/integracoes';
import * as Sentry from '@sentry/nextjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { register } from './instrumentation.ts';
import { ambienteWebDeTeste } from './teste/ambiente-de-teste.ts';

function usarAmbiente(env: Record<string, string>) {
  for (const [nome, valor] of Object.entries(env)) vi.stubEnv(nome, valor);
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('register do instrumentation', () => {
  it('BASE-09 o web recusa iniciar sem BETTER_AUTH_SECRET, citando o nome e nunca os valores', () => {
    usarAmbiente({ ...ambienteWebDeTeste, BETTER_AUTH_SECRET: '' });
    expect(register).toThrow(/BETTER_AUTH_SECRET/);
    expect(register).not.toThrow(new RegExp(ambienteWebDeTeste.CHAVE_HASH_CPF));
  });

  it('BASE-44 sem SENTRY_DSN o web inicia sem Sentry e capturarErro não faz nada', () => {
    usarAmbiente({ ...ambienteWebDeTeste, SENTRY_DSN: '' });
    expect(register).not.toThrow();
    expect(Sentry.getClient()).toBeUndefined();
    expect(() => capturarErro(new Error('sem destino'))).not.toThrow();
  });
});
