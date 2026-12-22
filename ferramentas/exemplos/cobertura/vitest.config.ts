// Roda um exemplo com o limite de cobertura da raiz (BASE-05).
// EXEMPLO_COBERTURA escolhe o teste: "pouca" ou "toda".
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { defineConfig } from 'vitest/config';
import raiz from '../../../vitest.config.ts';

const exemplo = process.env.EXEMPLO_COBERTURA ?? 'pouca';

export default defineConfig({
  root: import.meta.dirname,
  test: {
    include: [`${exemplo}.exemplo.ts`],
    coverage: {
      ...raiz.test?.coverage,
      include: ['classificar.ts'],
      reporter: ['text'],
      reportsDirectory: join(tmpdir(), `kofi-cobertura-${exemplo}`),
    },
  },
});
