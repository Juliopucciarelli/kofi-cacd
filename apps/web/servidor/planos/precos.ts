import { ErroDominio } from '@kofi/core';
import type { PrecosRes, SalvarPrecosReq } from '@kofi/contracts';
import { lerPrecos, salvarPrecos } from '@kofi/db';
import { escolherConcurso } from '../importacao/concursos';

type Ator = { id: string; ip: string | null };

/** Os preços de um concurso; concurso que não existe dá `nao_encontrado` (PLANOS-01, PLANOS-13). */
export async function lerPrecosPorConcurso(concursoId: string): Promise<PrecosRes> {
  const precos = await lerPrecos(concursoId);
  if (!precos) throw new ErroDominio('nao_encontrado');
  return precos;
}

/** O que a página `/admin/planos` mostra: os concursos para o seletor e os preços do escolhido, senão do CACD (PLANOS-01). */
export async function lerPrecosDoAdmin(concursoPedido: string | undefined) {
  const { concursos, escolhido } = await escolherConcurso(concursoPedido);
  return { concursos, precos: escolhido ? await lerPrecosPorConcurso(escolhido.id) : null };
}

/** Grava os preços enviados pelo Admin, com a auditoria, e devolve os preços do concurso como ficaram (PLANOS-04, PLANOS-08). */
export async function salvarPrecosDoAdmin(pedido: SalvarPrecosReq, ator: Ator): Promise<PrecosRes> {
  await salvarPrecos(pedido, ator);
  return lerPrecosPorConcurso(pedido.concursoId);
}
