import { Prisma } from '../gerado/prisma/client.js';

/** Uma coluna de outra tabela que aponta para a linha conferida. */
export type Referencia = { tabela: string; coluna: string };

/** `EXISTS` em alguma das tabelas, pela coluna que aponta para o id. Os nomes vêm de listas do código, nunca do pedido. */
export function existeEm(referencias: readonly Referencia[], id: string): Prisma.Sql {
  return Prisma.join(
    referencias.map(({ tabela, coluna }) => Prisma.sql`EXISTS (SELECT 1 FROM ${Prisma.raw(tabela)} WHERE ${Prisma.raw(coluna)} = ${id}::uuid)`),
    ' OR ',
  );
}
