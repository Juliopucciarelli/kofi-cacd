import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

// Os arquivos com supressão sem justificativa são criados aqui, numa pasta temporária,
// para que o repositório nunca tenha uma supressão sem justificativa.
let pastaRuim: string;

beforeAll(() => {
  pastaRuim = mkdtempSync(join(tmpdir(), 'kofi-supressoes-'));
  writeFileSync(
    join(pastaRuim, 'ts-ignore.ts'),
    ['export const numero = 1;', '// @ts-ignore REQ-006 nem com REQ', 'export const texto: string = numero;', ''].join('\n'), // BASE-03 dado de teste
  );
  writeFileSync(
    join(pastaRuim, 'sem-justificativa.ts'),
    [
      'export const numero = 1;',
      '// @ts-expect-error o tipo não bate', // BASE-03 dado de teste: sem justificativa
      'export const texto: string = numero;',
      '// eslint-disable-next-line no-console', // BASE-03 dado de teste: sem justificativa
      'console.log(texto);',
      '',
    ].join('\n'),
  );
});

afterAll(() => {
  rmSync(pastaRuim, { recursive: true, force: true });
});

function checar(...pastas: string[]) {
  const execucao = spawnSync(process.execPath, ['ferramentas/checar-supressoes.mjs', ...pastas], {
    encoding: 'utf8',
  });
  return { codigo: execucao.status, saida: execucao.stderr };
}

describe('supressões no pnpm lint', () => {
  it('BASE-03 falha com @ts-ignore, citando a linha', () => {
    const { codigo, saida } = checar(pastaRuim);
    expect(codigo).toBe(1);
    expect(saida).toContain(`${join(pastaRuim, 'ts-ignore.ts')}:2:`);
  });

  it('BASE-03 falha com @ts-expect-error e eslint-disable sem justificativa, citando cada linha', () => {
    const { codigo, saida } = checar(pastaRuim);
    expect(codigo).toBe(1);
    expect(saida).toContain(`${join(pastaRuim, 'sem-justificativa.ts')}:2:`);
    expect(saida).toContain(`${join(pastaRuim, 'sem-justificativa.ts')}:4:`);
  });

  it('BASE-03 aceita supressões com REQ, ID de critério ou link na mesma linha', () => {
    expect(checar('ferramentas/exemplos/supressoes/boas')).toEqual({ codigo: 0, saida: '' });
  });

  it('BASE-03 passa no código de apps/ e packages/', () => {
    expect(checar()).toEqual({ codigo: 0, saida: '' });
  });
});
