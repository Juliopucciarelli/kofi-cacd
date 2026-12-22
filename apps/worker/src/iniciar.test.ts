import { capturarErro } from '@kofi/integracoes';
import * as Sentry from '@sentry/node';
import { describe, expect, it } from 'vitest';
import { ambienteDeTeste } from '../teste/ambiente-de-teste.ts';
import { iniciarWorker } from './iniciar.ts';

describe('iniciarWorker', () => {
  it('BASE-09 o worker recusa iniciar sem CHAVE_CIFRA_DADOS, citando o nome e nunca os valores', () => {
    const iniciar = () => iniciarWorker({ ...ambienteDeTeste, CHAVE_CIFRA_DADOS: undefined });
    expect(iniciar).toThrow(/CHAVE_CIFRA_DADOS/);
    expect(iniciar).not.toThrow(new RegExp(ambienteDeTeste.CHAVE_HASH_CPF));
  });

  it('BASE-44 sem SENTRY_DSN o worker inicia sem Sentry e capturarErro não faz nada', () => {
    const ambiente = iniciarWorker({ ...ambienteDeTeste, SENTRY_DSN: '' });
    expect(ambiente.SENTRY_DSN).toBeUndefined();
    expect(Sentry.getClient()).toBeUndefined();
    expect(() => capturarErro(new Error('sem destino'), { fila: 'teste' })).not.toThrow();
  });
});
