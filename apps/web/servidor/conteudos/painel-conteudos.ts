import { escolherConcurso } from '../importacao/concursos';
import { ultimaImportacaoDoTipo } from '../importacao/ultima-importacao';

/**
 * O que a página /admin/conteudos mostra: os concursos, o escolhido (o CACD quando nenhum vem) e a última
 * importação de apostilas dele (CONTEUDO-01, CONTEUDO-15).
 */
export async function painelConteudos(concursoPedido: string | undefined) {
  const { concursos, escolhido } = await escolherConcurso(concursoPedido);
  if (!escolhido) return { concursos, concursoId: '', ultima: { importacao: null } };
  return { concursos, concursoId: escolhido.id, ultima: await ultimaImportacaoDoTipo(escolhido.id, 'conteudos') };
}
