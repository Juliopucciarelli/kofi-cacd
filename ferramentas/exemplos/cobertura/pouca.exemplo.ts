import { expect, it } from 'vitest';
import { classificar } from './classificar.ts';

it('cobre só a faixa A', () => {
  expect(classificar(10)).toBe('A');
});
