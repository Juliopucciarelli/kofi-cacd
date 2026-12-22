import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const ci = readFileSync('.github/workflows/ci.yml', 'utf8');

describe('CI do GitHub Actions', () => {
  it('BASE-06 roda em pull request contra main', () => {
    expect(ci).toMatch(/^on:\n {2}pull_request:\n {4}branches: \[main\]$/m);
  });

  it('BASE-06 sobe PostgreSQL 17 com a base kofi_test', () => {
    expect(ci).toMatch(/image: postgres:17\n/);
    expect(ci).toMatch(/POSTGRES_DB: kofi_test\n/);
    expect(ci).toMatch(/DATABASE_URL_TEST: postgresql:\/\/\S+\/kofi_test\n/);
  });

  it('BASE-06 roda lint, typecheck, test, jscpd e knip, um passo cada, sem ignorar falhas', () => {
    const passos = [...ci.matchAll(/^ {6}- run: (.+)$/gm)].map((passo) => passo[1]);
    expect(passos).toEqual(expect.arrayContaining(['pnpm lint', 'pnpm typecheck', 'pnpm test', 'pnpm jscpd', 'pnpm knip']));
    expect(ci).not.toMatch(/continue-on-error|\|\| true/);
  });
});
