import { readFileSync } from 'node:fs';
import { ESLint } from 'eslint';
import { beforeAll, describe, expect, it } from 'vitest';

let eslint: ESLint;

beforeAll(() => {
  eslint = new ESLint();
});

// Lê um exemplo e o lint como se estivesse no caminho dado, com a config da raiz.
async function errosDoExemplo(exemplo: string, caminho: string) {
  const codigo = readFileSync(`ferramentas/exemplos/lint/${exemplo}`, 'utf8');
  const [resultado] = await eslint.lintText(codigo, { filePath: caminho });
  return {
    arquivo: resultado?.filePath ?? '',
    erros: (resultado?.messages ?? []).filter((mensagem) => mensagem.severity === 2),
  };
}

describe('pnpm lint', () => {
  it.each([
    ['core-importa-db.ts', '@kofi/db'],
    ['core-importa-react.ts', 'react'],
  ])('BASE-02 falha quando packages/core importa %s, citando o arquivo', async (exemplo) => {
    const { arquivo, erros } = await errosDoExemplo(exemplo, 'packages/core/src/exemplo.ts');
    expect(arquivo.replaceAll('\\', '/')).toMatch(/packages\/core\/src\/exemplo\.ts$/);
    expect(erros.map((erro) => erro.ruleId)).toContain('no-restricted-imports');
  }, 60_000);

  it('BASE-02 aceita packages/core importando só node:', async () => {
    const { erros } = await errosDoExemplo('core-puro.ts', 'packages/core/src/exemplo.ts');
    expect(erros).toEqual([]);
  }, 60_000);

  it('BASE-02 deixa apps/web importar @kofi/db', async () => {
    const { erros } = await errosDoExemplo('core-importa-db.ts', 'apps/web/servidor/exemplo.ts');
    expect(erros).toEqual([]);
  }, 60_000);

  it.each(['packages/core/src/exemplo.ts', 'apps/web/servidor/exemplo.ts', 'apps/worker/src/exemplo.ts'])(
    'BASE-04 falha com o tipo any em %s, citando a linha',
    async (caminho) => {
      const { erros } = await errosDoExemplo('usa-any.ts', caminho);
      const erroAny = erros.find((erro) => erro.ruleId === '@typescript-eslint/no-explicit-any');
      expect(erroAny?.line).toBe(2);
    },
    60_000,
  );
});
