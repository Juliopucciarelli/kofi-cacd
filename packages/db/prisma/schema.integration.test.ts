import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';

const PASTA_DB = fileURLToPath(new URL('..', import.meta.url));
const CLI_PRISMA = fileURLToPath(new URL('../node_modules/prisma/build/index.js', import.meta.url));

it('BASE-11 migrate diff entre migrations e schema.prisma sai vazio', () => {
  const resultado = spawnSync(
    process.execPath,
    [
      CLI_PRISMA,
      'migrate',
      'diff',
      '--from-migrations',
      'prisma/migrations',
      '--to-schema',
      'prisma/schema.prisma',
      '--exit-code',
    ],
    { cwd: PASTA_DB, env: process.env, encoding: 'utf8', timeout: 120_000 },
  );
  // --exit-code: 0 = sem diferença, 2 = há diferença, 1 = erro.
  expect(resultado.stderr + resultado.stdout).not.toMatch(/Error/);
  expect(resultado.status).toBe(0);
});
