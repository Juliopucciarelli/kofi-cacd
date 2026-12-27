import { escolherConcurso } from '../importacao/concursos';

/** O que a página /admin/conteudos mostra: os concursos e o escolhido, o CACD quando nenhum vem (CONTEUDO-01). */
export async function painelConteudos(concursoPedido: string | undefined) {
  const { concursos, escolhido } = await escolherConcurso(concursoPedido);
  return { concursos, concursoId: escolhido?.id ?? '' };
}
