import { obterPrisma } from '@kofi/db';

/** Toda coluna do banco com chave estrangeira para a tabela dada, como `tabela.coluna`, em ordem. */
export async function chavesEstrangeirasPara(tabela: string): Promise<string[]> {
  const chaves = await obterPrisma().$queryRaw<{ chave: string }[]>`
    SELECT c.conrelid::regclass::text || '.' || a.attname AS chave
      FROM pg_constraint c
      JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = ANY (c.conkey)
     WHERE c.contype = 'f' AND c.confrelid = ${tabela}::regclass`;
  return chaves.map(({ chave }) => chave).sort();
}

/** As referências conferidas pelo código, no mesmo formato, para comparar com `chavesEstrangeirasPara`. */
export const comoChaves = (referencias: readonly { tabela: string; coluna: string }[]): string[] => referencias.map(({ tabela, coluna }) => `${tabela}.${coluna}`).sort();
