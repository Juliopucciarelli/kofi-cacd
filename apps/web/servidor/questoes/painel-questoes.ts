import { contarQuestoesPorTipo } from '@kofi/db';
import { escolherConcurso } from '../importacao/concursos';
import { ultimaImportacaoDoTipo } from '../importacao/ultima-importacao';

/**
 * O que a página /admin/questoes mostra: os concursos, o escolhido (o CACD quando nenhum vem), as questões
 * dele por tipo e a última importação de questões (IMPQ-01, IMPQ-19).
 */
export async function painelQuestoes(concursoPedido: string | undefined) {
  const { concursos, escolhido } = await escolherConcurso(concursoPedido);
  if (!escolhido) return { concursos, concursoId: '', totais: { certoErrado: 0, multiplaEscolha: 0, discursiva: 0 }, ultima: { importacao: null } };
  const [totais, ultima] = await Promise.all([contarQuestoesPorTipo(escolhido.id), ultimaImportacaoDoTipo(escolhido.id, 'questoes')]);
  return { concursos, concursoId: escolhido.id, totais, ultima };
}
