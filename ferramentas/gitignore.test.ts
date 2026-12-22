import { spawnSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';

function estaIgnorado(caminho: string): boolean {
  // check-ignore: 0 = ignorado, 1 = não ignorado.
  return spawnSync('git', ['check-ignore', '-q', '--no-index', caminho]).status === 0;
}

describe('arquivos fora do Git', () => {
  it.each(['.env', '.env.local', '.env.production', 'apps/web/.env'])('BASE-08 ignora %s', (caminho) => {
    expect(estaIgnorado(caminho)).toBe(true);
  });

  it.each(['node_modules/pacote/index.js', 'packages/core/dist/index.js', 'apps/web/.next/server.js'])(
    'BASE-08 ignora a saída %s',
    (caminho) => {
      expect(estaIgnorado(caminho)).toBe(true);
    },
  );

  it.each([
    'Seed_Producao_Kofi_PostgreSQL/01_Edital_e_RaioX/assuntos.csv',
    'dados/Seed_Producao_Kofi_PostgreSQL/README.md',
  ])('BASE-08 ignora a carga editorial em %s', (caminho) => {
    expect(estaIgnorado(caminho)).toBe(true);
  });

  it('BASE-08 mantém .env.example no Git', () => {
    expect(estaIgnorado('.env.example')).toBe(false);
  });
});
