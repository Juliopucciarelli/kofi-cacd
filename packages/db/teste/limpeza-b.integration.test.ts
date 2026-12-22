import { expect, it } from 'vitest';
import { gravarConcursoDeLimpeza } from './gravar-concurso-limpeza.ts';

// Par de limpeza-a: roda em outro arquivo e grava o mesmo concurso.
it('BASE-54 começa cada arquivo de teste com as tabelas vazias', async () => {
  const resultado = await gravarConcursoDeLimpeza();
  expect(resultado.antes, 'base vazia no início do arquivo').toBe('0');
  expect(resultado.depois, 'uma linha depois do insert').toBe('1');
});
