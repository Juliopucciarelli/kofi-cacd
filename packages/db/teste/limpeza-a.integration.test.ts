import { expect, it } from 'vitest';
import { gravarConcursoDeLimpeza } from './gravar-concurso-limpeza.ts';

it('BASE-54 começa cada arquivo de teste com as tabelas vazias', async () => {
  const { antes, depois } = await gravarConcursoDeLimpeza();
  expect(antes).toBe('0');
  expect(depois).toBe('1');
});
