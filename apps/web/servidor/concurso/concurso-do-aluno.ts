import { ErroDominio } from '@kofi/core';
import { gravarConcursoEscolhido, lerConcursoEscolhido, listarConcursosAtivos } from '@kofi/db';

export type SituacaoDoConcurso = { tipo: 'escolhido'; concursoId: string } | { tipo: 'escolher' };

/**
 * O concurso do aluno para a área dele. Já escolhido, segue (CHECKOUT-04); sem escolha e com um só concurso
 * ativo, grava esse e segue (CHECKOUT-01); senão, o aluno precisa escolher em `/concurso` (CHECKOUT-02).
 * Duas abas ao mesmo tempo gravam uma vez: a segunda relê o que a primeira gravou.
 */
export async function garantirConcursoEscolhido(usuarioId: string): Promise<SituacaoDoConcurso> {
  const escolhido = await lerConcursoEscolhido(usuarioId);
  if (escolhido) return { tipo: 'escolhido', concursoId: escolhido };
  const ativos = await listarConcursosAtivos();
  const [unico] = ativos;
  if (ativos.length !== 1 || !unico) return { tipo: 'escolher' };
  if (await gravarConcursoEscolhido(usuarioId, unico.id)) return { tipo: 'escolhido', concursoId: unico.id };
  const gravado = await lerConcursoEscolhido(usuarioId);
  return gravado ? { tipo: 'escolhido', concursoId: gravado } : { tipo: 'escolher' };
}

/** Os concursos que `/concurso` oferece: só os ativos, em ordem de nome (CHECKOUT-02, Q13). */
export function listarConcursosParaEscolha(): Promise<{ id: string; nome: string }[]> {
  return listarConcursosAtivos();
}

/**
 * Grava a escolha feita em `/concurso` (CHECKOUT-03). Concurso que não existe ou não está ativo dá
 * `entrada_invalida`; aluno que já escolheu dá `concurso_ja_escolhido`, sem mudar o gravado (CHECKOUT-06).
 */
export async function gravarEscolhaDoConcurso(usuarioId: string, concursoId: string): Promise<{ concursoId: string }> {
  const ativos = await listarConcursosAtivos();
  if (!ativos.some((concurso) => concurso.id === concursoId)) throw new ErroDominio('entrada_invalida');
  if (!(await gravarConcursoEscolhido(usuarioId, concursoId))) throw new ErroDominio('concurso_ja_escolhido');
  return { concursoId };
}
