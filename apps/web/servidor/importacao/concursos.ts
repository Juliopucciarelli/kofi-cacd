import { ErroDominio, LIMITE_ARQUIVO_IMPORTACAO_BYTES } from '@kofi/core';
import { listarConcursos } from '@kofi/db';

/**
 * Corpo aceito pelas rotas da importação: o CSV de até 25 MB vai dentro de um JSON, e o escape das aspas
 * de um CSV todo entre aspas quase dobra o tamanho. O limite de 25 MB do arquivo é conferido na leitura (ARVORE-15, IMPQ-15).
 */
export const LIMITE_CORPO_IMPORTACAO_BYTES = 3 * LIMITE_ARQUIVO_IMPORTACAO_BYTES;

/** Recusa o concurso que não está cadastrado. */
export async function garantirConcurso(concursoId: string): Promise<void> {
  const concursos = await listarConcursos();
  if (!concursos.some((concurso) => concurso.id === concursoId)) throw new ErroDominio('nao_encontrado');
}

/** Os concursos e o escolhido: o pedido, senão o CACD, senão o primeiro (ARVORE-01, IMPQ-01). */
export async function escolherConcurso(concursoPedido: string | undefined) {
  const concursos = await listarConcursos();
  const escolhido =
    concursos.find((concurso) => concurso.id === concursoPedido) ??
    concursos.find((concurso) => concurso.sigla === 'CACD') ??
    concursos[0];
  return { concursos, escolhido };
}
