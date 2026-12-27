import { CODIGO_DA_RECUSA, ErroDominio, lerApostila, recusaDoTexto } from '@kofi/core';
import type { ApostilaRes, CriarApostilaReq, EditarApostilaReq } from '@kofi/contracts';
import { buscarApostila, criarApostila, editarApostila, listarSubtopicosParaApostila } from '@kofi/db';
import { z } from 'zod';
import { escolherConcurso, garantirConcurso } from '../importacao/concursos';

const IdApostila = z.uuid();

/** A apostila inteira para o Admin; id que não é uuid ou não existe dá `nao_encontrado`. */
export async function lerApostilaDoAdmin(id: string): Promise<ApostilaRes> {
  const apostila = IdApostila.safeParse(id).success ? await buscarApostila(id) : null;
  if (!apostila) throw new ErroDominio('nao_encontrado');
  return apostila;
}

/**
 * Cria a apostila com o subtópico, a trilha e o Markdown: título e duração saem do Markdown como na
 * importação, com as mesmas recusas, cada uma com o seu código (CONTEUDO-18, review R1).
 */
export async function criarApostilaDoAdmin(pedido: CriarApostilaReq): Promise<ApostilaRes> {
  await garantirConcurso(pedido.concursoId);
  const lida = lerApostila(pedido.corpoMd);
  if ('motivo' in lida) throw new ErroDominio(CODIGO_DA_RECUSA[lida.motivo]);
  const id = await criarApostila({ concursoId: pedido.concursoId, subtopicoId: pedido.subtopicoId, trilha: pedido.trilha, ...lida });
  return lerApostilaDoAdmin(id);
}

/**
 * Edita título, duração, status e Markdown; o Markdown novo é recusado só pelo texto (U+FFFD e caractere
 * nulo), sem exigir a linha "# ", antes de abrir a transação (CONTEUDO-19, Q16).
 */
export async function editarApostilaDoAdmin(id: string, pedido: EditarApostilaReq): Promise<ApostilaRes> {
  if (!IdApostila.safeParse(id).success) throw new ErroDominio('nao_encontrado');
  const recusa = recusaDoTexto(pedido.corpoMd);
  if (recusa) throw new ErroDominio(CODIGO_DA_RECUSA[recusa]);
  await editarApostila(id, pedido);
  return lerApostilaDoAdmin(id);
}

/** O que a página "Nova apostila" mostra: o concurso escolhido e os subtópicos dele (CONTEUDO-18). */
export async function paginaNovaApostila(concursoPedido: string | undefined) {
  const { escolhido } = await escolherConcurso(concursoPedido);
  if (!escolhido) throw new ErroDominio('nao_encontrado');
  return { concurso: { id: escolhido.id, nome: escolhido.nome }, subtopicos: await listarSubtopicosParaApostila(escolhido.id) };
}
