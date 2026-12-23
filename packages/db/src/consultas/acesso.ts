import { obterPrisma } from '../cliente.js';
import type { Prisma } from '../gerado/prisma/client.js';

export type TransacaoCota = Prisma.TransactionClient;

export interface LicencasAtivas {
  produtos: { codigo: string; escopoExtra: string | null }[];
  simuladosComprados: string[];
}

interface ChaveDoConsumo {
  usuarioId: string;
  concursoId: string;
  chave: string;
}

/**
 * Licenças do aluno no concurso que valem em `agora`: assinaturas com status ativa e dentro da
 * vigência (ACESSO-17), e as compras unitárias de simulado do concurso cujo pagamento está
 * confirmado, ou que não têm pagamento, como a cortesia (ACESSO-41).
 */
export async function listarLicencasAtivas(usuarioId: string, concursoId: string, agora: Date): Promise<LicencasAtivas> {
  const prisma = obterPrisma();
  const assinaturas = await prisma.assinaturas.findMany({
    where: { usuario_id: usuarioId, concurso_id: concursoId, status: 'ativa', inicio_em: { lte: agora }, fim_em: { gt: agora } },
    select: { produto_codigo: true, escopo_extra: true },
  });
  const compras = await prisma.simulados_avulsos_comprados.findMany({
    where: {
      usuario_id: usuarioId,
      simulados: { concurso_id: concursoId },
      OR: [{ pagamento_id: null }, { pagamentos: { status: 'confirmado' } }],
    },
    select: { simulado_id: true },
  });
  return {
    produtos: assinaturas.map((a) => ({ codigo: a.produto_codigo, escopoExtra: a.escopo_extra })),
    simuladosComprados: compras.map((c) => c.simulado_id),
  };
}

/**
 * Roda `fn` numa transação que segura um lock de cada cota pedida (aluno, concurso e chave) até o
 * commit, para dois pedidos simultâneos nunca contarem a mesma vaga. Os locks são tomados em ordem
 * alfabética, então dois lotes com cotas em comum nunca travam um ao outro.
 */
export function comLocksDasCotas<T>(cotas: ChaveDoConsumo[], fn: (tx: TransacaoCota) => Promise<T>): Promise<T> {
  const locks = [...new Set(cotas.map(({ usuarioId, concursoId, chave }) => `${usuarioId}|${concursoId}|${chave}`))].sort();
  return obterPrisma().$transaction(async (tx) => {
    for (const lock of locks) await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${lock}, 0))::text AS lock`;
    return fn(tx);
  });
}

/** Se o item já foi contado nesta cota e quantos itens ela já tem. */
export async function lerConsumo(
  tx: TransacaoCota,
  { usuarioId, concursoId, chave, recursoId }: ChaveDoConsumo & { recursoId: string },
): Promise<{ jaContado: boolean; contados: number }> {
  const onde = { usuario_id: usuarioId, concurso_id: concursoId, recurso: chave };
  // Uma consulta por vez: a transação interativa usa uma só conexão.
  const contados = await tx.consumo_free.count({ where: onde });
  const item = await tx.consumo_free.findFirst({ where: { ...onde, recurso_id: recursoId }, select: { id: true } });
  return { jaContado: item !== null, contados };
}

/** Grava o item na cota. */
export async function gravarConsumo(tx: TransacaoCota, { usuarioId, concursoId, chave, recursoId }: ChaveDoConsumo & { recursoId: string }): Promise<void> {
  await tx.consumo_free.create({ data: { usuario_id: usuarioId, concurso_id: concursoId, recurso: chave, recurso_id: recursoId } });
}
