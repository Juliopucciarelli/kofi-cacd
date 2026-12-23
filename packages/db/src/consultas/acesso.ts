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

/** Licenças do aluno no concurso que valem em `agora`: status ativa e dentro da vigência. */
export async function listarLicencasAtivas(usuarioId: string, concursoId: string, agora: Date): Promise<LicencasAtivas> {
  const assinaturas = await obterPrisma().assinaturas.findMany({
    where: { usuario_id: usuarioId, concurso_id: concursoId, status: 'ativa', inicio_em: { lte: agora }, fim_em: { gt: agora } },
    select: { produto_codigo: true, escopo_extra: true },
  });
  return {
    produtos: assinaturas.map((a) => ({ codigo: a.produto_codigo, escopoExtra: a.escopo_extra })),
    simuladosComprados: [],
  };
}

/**
 * Roda `fn` numa transação que segura um lock só desta cota (aluno, concurso e chave) até o commit,
 * para dois pedidos simultâneos nunca contarem a mesma vaga.
 */
export function comLockDeCota<T>({ usuarioId, concursoId, chave }: ChaveDoConsumo, fn: (tx: TransacaoCota) => Promise<T>): Promise<T> {
  return obterPrisma().$transaction(async (tx) => {
    const lock = `${usuarioId}|${concursoId}|${chave}`;
    await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${lock}, 0))::text AS lock`;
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
