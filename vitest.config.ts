import { existsSync } from 'node:fs';
import { defineConfig } from 'vitest/config';

if (existsSync('.env')) process.loadEnvFile('.env');

const ignorar = ['**/node_modules/**', '**/dist/**', '**/.next/**', 'ferramentas/exemplos/**'];

export default defineConfig({
  // "kofi-fonte" faz os testes usarem o src/ dos pacotes, sem build antes.
  resolve: { conditions: ['kofi-fonte', 'module', 'node', 'development|production'] },
  ssr: { resolve: { conditions: ['kofi-fonte', 'module', 'node', 'development|production'] } },
  test: {
    // `pnpm test` liga a cobertura; abaixo de 80% de linhas em packages/core ele falha (BASE-05).
    coverage: {
      provider: 'v8',
      include: ['packages/core/src/**/*.ts'],
      exclude: ['**/*.test.ts'],
      thresholds: { lines: 80 },
    },
    projects: [
      {
        extends: true,
        test: {
          name: 'unidade',
          include: ['**/*.test.{ts,tsx}'],
          exclude: [...ignorar, '**/*.integration.test.{ts,tsx}'],
          environment: 'node',
        },
      },
      {
        extends: true,
        test: {
          name: 'integracao',
          include: ['**/*.integration.test.{ts,tsx}'],
          exclude: ignorar,
          environment: 'node',
          globalSetup: ['packages/db/teste/preparar-base.ts'],
          setupFiles: ['packages/db/teste/limpar.ts'],
          fileParallelism: false,
          testTimeout: 30_000,
          hookTimeout: 180_000,
        },
      },
    ],
  },
});
