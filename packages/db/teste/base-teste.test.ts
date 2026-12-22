import { describe, expect, it } from 'vitest';
import { exigirBaseDeTeste } from './base-teste.ts';

describe('trava da base de teste', () => {
  it('BASE-53 recusa a base kofi citando o nome, antes de conectar', () => {
    expect(() => exigirBaseDeTeste('postgresql://u:s@127.0.0.1:5432/kofi')).toThrow('"kofi" não é kofi_test');
  });

  it('BASE-53 recusa uma base com sufixo parecido', () => {
    expect(() => exigirBaseDeTeste('postgresql://u:s@127.0.0.1:5432/kofi_test_copia')).toThrow(
      '"kofi_test_copia" não é kofi_test',
    );
  });

  it('BASE-53 recusa quando DATABASE_URL_TEST não está definida', () => {
    expect(() => exigirBaseDeTeste(undefined)).toThrow('DATABASE_URL_TEST não definida');
  });

  it('BASE-53 aceita exatamente kofi_test', () => {
    expect(exigirBaseDeTeste('postgresql://u:s@127.0.0.1:5432/kofi_test').pathname).toBe('/kofi_test');
  });
});
