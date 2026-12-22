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

  it('BASE-14 falha quando dados_fiscais_usuario é acessado fora de consultas/usuarios.ts', async () => {
    const { erros } = await errosDoExemplo('le-dados-fiscais.ts', 'apps/web/servidor/exemplo.ts');
    expect(erros.map((erro) => erro.ruleId)).toContain('no-restricted-properties');
  }, 60_000);

  it('BASE-14 deixa consultas/usuarios.ts acessar dados_fiscais_usuario', async () => {
    const { erros } = await errosDoExemplo('le-dados-fiscais.ts', 'packages/db/src/consultas/usuarios.ts');
    expect(erros.map((erro) => erro.ruleId)).not.toContain('no-restricted-properties');
  }, 60_000);

  describe('CASCA-03 cor solta em .tsx de apps/web e packages/ui', () => {
    const caminhos = ['apps/web/app/exemplo.tsx', 'packages/ui/src/componentes/exemplo.tsx'];
    const casos = caminhos.flatMap((caminho) => [
      ['cor-hexadecimal.tsx', caminho, [2]],
      ['cor-rgb.tsx', caminho, [2, 2]],
      ['valor-arbitrario.tsx', caminho, [2]],
    ]) as [string, string, number[]][];

    it.each(casos)('CASCA-03 falha com %s em %s, citando a linha', async (exemplo, caminho, linhas) => {
      const { arquivo, erros } = await errosDoExemplo(exemplo, caminho);
      expect(arquivo.replaceAll('\\', '/')).toMatch(new RegExp(`${caminho.replaceAll('.', '\\.')}$`));
      const daRegra = erros.filter((erro) => erro.ruleId === 'kofi/sem-cor-solta');
      expect(daRegra.map((erro) => erro.line)).toEqual(linhas);
    }, 60_000);

    it.each(caminhos)('CASCA-03 aceita tokens, variante data-[...]: , variável (--x) e âncora #conteudo em %s', async (caminho) => {
      const { erros } = await errosDoExemplo('cor-com-token.tsx', caminho);
      expect(erros).toEqual([]);
    }, 60_000);

    it('CASCA-03 pnpm lint imprime arquivo:linha do erro', async () => {
      const codigo = readFileSync('ferramentas/exemplos/lint/cor-hexadecimal.tsx', 'utf8');
      const resultados = await eslint.lintText(codigo, { filePath: 'apps/web/app/exemplo.tsx' });
      const saida = await (await eslint.loadFormatter('stylish')).format(resultados);
      expect(saida.replaceAll('\\', '/')).toMatch(/apps\/web\/app\/exemplo\.tsx\s+2:\d+\s+error .* kofi\/sem-cor-solta/);
    }, 60_000);
  });

  it('BASE-14 falha quando apps/web/app importa @kofi/core/cripto', async () => {
    const { erros } = await errosDoExemplo('importa-cripto.ts', 'apps/web/app/exemplo.tsx');
    expect(erros.map((erro) => erro.ruleId)).toContain('no-restricted-imports');
  }, 60_000);
});
