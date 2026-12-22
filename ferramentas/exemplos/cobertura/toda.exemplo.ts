import { expect, it } from 'vitest';
import { classificar } from './classificar.ts';

it('cobre todas as faixas', () => {
  expect(() => classificar(-1)).toThrow();
  expect(classificar(10)).toBe('A');
  expect(classificar(50)).toBe('B');
  expect(classificar(70)).toBe('C');
  expect(classificar(90)).toBe('D');
  expect(() => classificar(101)).toThrow();
});
