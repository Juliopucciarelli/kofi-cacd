import { contarArvore, listarConcursos } from '@kofi/db';
import { ultimaImportacaoArvore } from './ultima-importacao-arvore';

/**
 * O que a página /admin/assuntos mostra: os concursos, o escolhido (o CACD quando nenhum vem), os totais
 * dele e a última importação (ARVORE-01, ARVORE-26).
 */
export async function painelArvore(concursoPedido: string | undefined) {
  const concursos = await listarConcursos();
  const escolhido =
    concursos.find((concurso) => concurso.id === concursoPedido) ??
    concursos.find((concurso) => concurso.sigla === 'CACD') ??
    concursos[0];
  if (!escolhido) return { concursos, concursoId: '', totais: { frentes: 0, itens: 0, subtopicos: 0 }, ultima: { importacao: null } };
  const [totais, ultima] = await Promise.all([contarArvore(escolhido.id), ultimaImportacaoArvore(escolhido.id)]);
  return { concursos, concursoId: escolhido.id, totais, ultima };
}
