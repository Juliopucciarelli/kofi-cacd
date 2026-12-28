import { CODIGO_DA_RECUSA, ErroDominio, lerApostila, recusaDoTexto } from '@kofi/core';
import type { ApostilaRes, CriarApostilaReq, EditarApostilaReq } from '@kofi/contracts';
import { buscarApostila, criarApostila, editarApostila, excluirApostila, listarFrentes } from '@kofi/db';
import { z } from 'zod';
import { escolherConcurso, garantirConcurso } from '../importacao/concursos';

const IdApostila = z.uuid();

/** O Admin da sessão e o IP do pedido, para a auditoria (CONTEUDO-23). */
type Ator = { id: string; ip: string | null };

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
export async function criarApostilaDoAdmin(pedido: CriarApostilaReq, ator: Ator): Promise<ApostilaRes> {
  await garantirConcurso(pedido.concursoId);
  const lida = lerApostila(pedido.corpoMd);
  if ('motivo' in lida) throw new ErroDominio(CODIGO_DA_RECUSA[lida.motivo]);
  const id = await criarApostila({ concursoId: pedido.concursoId, subtopicoId: pedido.subtopicoId, trilha: pedido.trilha, ...lida }, ator);
  return lerApostilaDoAdmin(id);
}

/** Exclui a apostila que nenhum aluno leu (CONTEUDO-20); id que não é uuid ou não existe dá `nao_encontrado`. */
export async function excluirApostilaDoAdmin(id: string, ator: Ator): Promise<{ id: string }> {
  if (!IdApostila.safeParse(id).success) throw new ErroDominio('nao_encontrado');
  await excluirApostila(id, ator);
  return { id };
}

/**
 * Edita título, duração, status e Markdown; o Markdown novo é recusado só pelo texto (U+FFFD e caractere
 * nulo), sem exigir a linha "# ", antes de abrir a transação (CONTEUDO-19, Q16).
 */
export async function editarApostilaDoAdmin(id: string, pedido: EditarApostilaReq, ator: Ator): Promise<ApostilaRes> {
  if (!IdApostila.safeParse(id).success) throw new ErroDominio('nao_encontrado');
  const recusa = recusaDoTexto(pedido.corpoMd);
  if (recusa) throw new ErroDominio(CODIGO_DA_RECUSA[recusa]);
  await editarApostila(id, pedido, ator);
  return lerApostilaDoAdmin(id);
}

/**
 * O que a página "Nova apostila" mostra: o concurso escolhido e as frentes do Raio X dele; os subtópicos vêm
 * da busca da autossugestão (CONTEUDO-18, ADMIMP-10).
 */
export async function paginaNovaApostila(concursoPedido: string | undefined) {
  const { escolhido } = await escolherConcurso(concursoPedido);
  if (!escolhido) throw new ErroDominio('nao_encontrado');
  return { concurso: { id: escolhido.id, nome: escolhido.nome }, frentes: await listarFrentes(escolhido.id) };
}
