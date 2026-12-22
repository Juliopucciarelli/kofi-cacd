import { existsSync } from 'node:fs';
import { defineConfig } from 'vitest/config';

if (existsSync('.env')) process.loadEnvFile('.env');

const ignorar = ['**/node_modules/**', '**/dist/**', '**/.next/**'];

export default defineConfig({
  // "kofi-fonte" faz os testes usarem o src/ dos pacotes, sem build antes.
  resolve: { conditions: ['kofi-fonte', 'module', 'node', 'development|production'] },
  ssr: { resolve: { conditions: ['kofi-fonte', 'module', 'node', 'development|production'] } },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: 'unidade',
          include: ['**/*.test.{ts,tsx}'],
          exclude: [...ignorar, '**/*.integration.test.ts'],
          environment: 'node',
        },
      },
      {
        extends: true,
        test: {
          name: 'integracao',
          include: ['**/*.integration.test.ts'],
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
