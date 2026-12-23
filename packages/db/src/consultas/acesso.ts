import { gerarId } from '@kofi/core';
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

type ItemDoConsumo = ChaveDoConsumo & { recursoId: string };

/**
 * Se o item já está confirmado nesta cota e quantos outros itens ocupam vaga nela em `agora`: os
 * confirmados e as reservas de IA que ainda valem. A reserva vencida não conta; a do próprio item
 * também não, para o retry da mesma chamada reaproveitá-la.
 */
export async function lerConsumo(tx: TransacaoCota, { usuarioId, concursoId, chave, recursoId, agora }: ItemDoConsumo & { agora: Date }): Promise<{ jaContado: boolean; contados: number }> {
  const onde = { usuario_id: usuarioId, concurso_id: concursoId, recurso: chave };
  // Uma consulta por vez: a transação interativa usa uma só conexão.
  const contados = await tx.consumo_free.count({
    where: { ...onde, recurso_id: { not: recursoId }, OR: [{ reservado_ate: null }, { reservado_ate: { gt: agora } }] },
  });
  const item = await tx.consumo_free.findFirst({ where: { ...onde, recurso_id: recursoId, reservado_ate: null }, select: { id: true } });
  return { jaContado: item !== null, contados };
}

/**
 * Grava o item na cota, confirmado (`reservadoAte` nulo) ou reservado até a data. Uma reserva do
 * mesmo item é reaproveitada; uma linha confirmada nunca volta a ser reserva. Devolve o id da linha.
 */
export async function gravarConsumo(tx: TransacaoCota, { usuarioId, concursoId, chave, recursoId, reservadoAte }: ItemDoConsumo & { reservadoAte: Date | null }): Promise<string | null> {
  const linhas = await tx.$queryRaw<{ id: string }[]>`
    INSERT INTO consumo_free (id, usuario_id, concurso_id, recurso, recurso_id, reservado_ate)
    VALUES (${gerarId()}::uuid, ${usuarioId}::uuid, ${concursoId}::uuid, ${chave}, ${recursoId}::uuid, ${reservadoAte}::timestamptz)
    ON CONFLICT (usuario_id, concurso_id, recurso, recurso_id)
      DO UPDATE SET reservado_ate = EXCLUDED.reservado_ate WHERE consumo_free.reservado_ate IS NOT NULL
    RETURNING id::text AS id`;
  return linhas[0]?.id ?? null;
}

/** Confirma a reserva que ainda vale em `agora`; `false` quando ela venceu ou foi apagada. */
export async function confirmarReserva(tx: TransacaoCota, id: string, agora: Date): Promise<boolean> {
  const { count } = await tx.consumo_free.updateMany({ where: { id, reservado_ate: { gt: agora } }, data: { reservado_ate: null } });
  return count === 1;
}

/** Apaga a reserva da chamada de IA que falhou; uma linha confirmada nunca é apagada. */
export async function apagarReserva(id: string): Promise<void> {
  await obterPrisma().consumo_free.deleteMany({ where: { id, reservado_ate: { not: null } } });
}
