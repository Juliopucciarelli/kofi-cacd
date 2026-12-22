import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import raiz from '../vitest.config.ts';

// Roda o Vitest com cobertura sobre um exemplo, usando o limite da config da raiz.
function rodarExemplo(exemplo: 'pouca' | 'toda') {
  const execucao = spawnSync(
    process.execPath,
    ['node_modules/vitest/vitest.mjs', 'run', '--coverage', '--config', 'ferramentas/exemplos/cobertura/vitest.config.ts'],
    { encoding: 'utf8', env: { ...process.env, EXEMPLO_COBERTURA: exemplo } },
  );
  return { codigo: execucao.status, saida: execucao.stdout + execucao.stderr };
}

describe('cobertura no pnpm test', () => {
  it('BASE-05 pnpm test mede a cobertura de packages/core', () => {
    const scripts = JSON.parse(readFileSync('package.json', 'utf8')).scripts as Record<string, string>;
    expect(scripts.test).toMatch(/^vitest run .*--coverage/);
    expect(raiz.test?.coverage?.include).toEqual(['packages/core/src/**/*.ts']);
  });

  it('BASE-05 falha quando a cobertura de linhas fica abaixo de 80%', () => {
    const { codigo, saida } = rodarExemplo('pouca');
    expect(codigo).not.toBe(0);
    expect(saida).toMatch(/Coverage for lines \([\d.]+%\) does not meet global threshold \(80%\)/);
  }, 60_000);

  it('BASE-05 passa quando a cobertura de linhas chega a 80%', () => {
    const { codigo, saida } = rodarExemplo('toda');
    expect(saida).not.toMatch(/does not meet/);
    expect(codigo).toBe(0);
  }, 60_000);
});
