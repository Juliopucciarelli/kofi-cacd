import { Prisma } from '../gerado/prisma/client.js';

/** O texto tem o trecho, sem diferença de maiúsculas e acentos; `%`, `_` e `\` do trecho valem como letras. */
export function trechoSemAcento(texto: Prisma.Sql, trecho: string): Prisma.Sql {
  const literal = trecho.replace(/[\\%_]/g, (caractere) => `\\${caractere}`);
  return Prisma.sql`f_unaccent(${texto}) ILIKE '%' || f_unaccent(${literal}) || '%' ESCAPE '\\'`;
}
