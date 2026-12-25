import { contarQuestoesPorTipo } from '@kofi/db';
import { escolherConcurso } from '../importacao/concursos';

/** O que a página /admin/questoes mostra: os concursos, o escolhido (o CACD quando nenhum vem) e as questões dele por tipo (IMPQ-01). */
export async function painelQuestoes(concursoPedido: string | undefined) {
  const { concursos, escolhido } = await escolherConcurso(concursoPedido);
  if (!escolhido) return { concursos, concursoId: '', totais: { certoErrado: 0, multiplaEscolha: 0, discursiva: 0 } };
  return { concursos, concursoId: escolhido.id, totais: await contarQuestoesPorTipo(escolhido.id) };
}
