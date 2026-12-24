import { contarRaioX, listarConcursos } from '@kofi/db';
import { ultimaImportacaoRaioX } from './ultima-importacao-raiox';

/**
 * O que a página /admin/raiox mostra: os concursos, o escolhido (o CACD quando nenhum vem), os totais
 * dele e a última importação (ARVORE-01, ARVORE-26).
 */
export async function painelRaioX(concursoPedido: string | undefined) {
  const concursos = await listarConcursos();
  const escolhido =
    concursos.find((concurso) => concurso.id === concursoPedido) ??
    concursos.find((concurso) => concurso.sigla === 'CACD') ??
    concursos[0];
  if (!escolhido) return { concursos, concursoId: '', totais: { frentes: 0, itens: 0, subtopicos: 0 }, ultima: { importacao: null } };
  const [totais, ultima] = await Promise.all([contarRaioX(escolhido.id), ultimaImportacaoRaioX(escolhido.id)]);
  return { concursos, concursoId: escolhido.id, totais, ultima };
}
