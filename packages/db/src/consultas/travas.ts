import type { Prisma } from '../gerado/prisma/client.js';

/**
 * A trava consultiva do concurso até o fim da transação: as importações de Raio X, questões e apostilas e as
 * ações em massa do mesmo concurso passam uma de cada vez (ARVORE-20, IMPQ-20; req-017b, Q14).
 */
export async function travarImportacoesDoConcurso(tx: Prisma.TransactionClient, concursoId: string): Promise<void> {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`importacao:${concursoId}`}))`;
}
