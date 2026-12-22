import { spawnSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';

// Roda o mesmo tsc do pnpm typecheck sobre um exemplo, com as opções do tsconfig.base.
function checarTipos(exemplo: string) {
  const execucao = spawnSync(
    process.execPath,
    [
      'node_modules/typescript/bin/tsc',
      '--noEmit',
      '--strict',
      '--target',
      'ES2023',
      '--module',
      'NodeNext',
      '--moduleResolution',
      'NodeNext',
      '--allowImportingTsExtensions',
      '--skipLibCheck',
      `ferramentas/exemplos/tipos/${exemplo}`,
    ],
    { encoding: 'utf8' },
  );
  return { codigo: execucao.status, saida: execucao.stdout + execucao.stderr };
}

describe('lista fechada de ErroDominio', () => {
  it('BASE-40 um código fora de CODIGOS_ERRO falha no typecheck', () => {
    const { codigo, saida } = checarTipos('erro-fora-da-lista.ts');
    expect(codigo).not.toBe(0);
    expect(saida).toMatch(/erro-fora-da-lista\.ts\(3,\d+\): error TS2345: .*codigo_que_nao_existe/);
  }, 60_000);

  it('BASE-40 um código da lista passa no typecheck', () => {
    expect(checarTipos('erro-da-lista.ts')).toEqual({ codigo: 0, saida: '' });
  }, 60_000);
});
