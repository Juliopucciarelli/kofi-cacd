import type { AcaoEmMassaReq, Recusado } from '@kofi/contracts';
import { ErroDominio } from '@kofi/core';
import type { Prisma } from '../gerado/prisma/client.js';
import { travarImportacoesDoConcurso } from './travas.js';

type Travar<T> = (tx: Prisma.TransactionClient, concursoId: string, ids: readonly string[]) => Promise<T[]>;

/**
 * O começo de toda ação em massa, na transação: a trava das importações do concurso (Q14), depois os itens
 * marcados que existem no concurso, travados por `travar`; os que faltam já saem recusados (ARVORE-54).
 */
export async function travarItens<T extends { id: string }>(tx: Prisma.TransactionClient, pedido: AcaoEmMassaReq, travar: Travar<T>): Promise<{ travadas: T[]; recusados: Recusado[] }> {
  await travarImportacoesDoConcurso(tx, pedido.concursoId);
  const travadas = await travar(tx, pedido.concursoId, pedido.ids);
  return { travadas, recusados: naoEncontrados(pedido.ids, travadas) };
}

/**
 * O subtópico de destino de um movimento, conferido antes de qualquer escrita: um nó de nível 3 do próprio
 * concurso; qualquer outro destino é `entrada_invalida` e nada se move (ARVORE-47, N2).
 */
export async function lerDestino(tx: Prisma.TransactionClient, concursoId: string, subtopicoId: string): Promise<{ id: string; codigo: string }> {
  const destino = await tx.assuntos.findFirst({ where: { id: subtopicoId, concurso_id: concursoId, nivel_arvore: 3 }, select: { id: true, codigo: true } });
  if (!destino) throw new ErroDominio('entrada_invalida');
  return destino;
}

/** Os ids pedidos que a trava não achou no concurso: recusados como `nao_encontrado`, sem código (ARVORE-54). */
export function naoEncontrados(ids: readonly string[], achados: readonly { id: string }[]): Recusado[] {
  const presentes = new Set(achados.map(({ id }) => id));
  return ids.filter((id) => !presentes.has(id)).map((id) => ({ id, codigo: null, motivo: 'nao_encontrado' }));
}
