import { contarArvore, listarConcursos } from '@kofi/db';

/** O que a página /admin/assuntos mostra: os concursos, o escolhido (o CACD quando nenhum vem) e os totais dele (ARVORE-01). */
export async function painelArvore(concursoPedido: string | undefined) {
  const concursos = await listarConcursos();
  const escolhido =
    concursos.find((concurso) => concurso.id === concursoPedido) ??
    concursos.find((concurso) => concurso.sigla === 'CACD') ??
    concursos[0];
  const totais = escolhido ? await contarArvore(escolhido.id) : { frentes: 0, itens: 0, subtopicos: 0 };
  return { concursos, concursoId: escolhido?.id ?? '', totais };
}
