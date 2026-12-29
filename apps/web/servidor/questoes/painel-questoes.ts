import type { ListaQuestoesReq } from '@kofi/contracts';
import { contarQuestoesPorTipo, listarArvore, listarFrentes } from '@kofi/db';
import { escolherConcurso } from '../importacao/concursos';
import { ultimaImportacaoDoTipo } from '../importacao/ultima-importacao';
import { listarQuestoesDoAdmin } from './lista-questoes';

/**
 * O que a página /admin/questoes mostra: os concursos, o escolhido (o CACD quando nenhum vem), as questões
 * dele por tipo, a última importação de questões, as frentes do Raio X para o filtro, o Raio X inteiro para o
 * modal "Mover" e a página da lista com os filtros da URL (IMPQ-01, IMPQ-19, ARVORE-40, ARVORE-46).
 */
export async function painelQuestoes(concursoPedido: string | undefined, filtros: Omit<ListaQuestoesReq, 'concursoId'> = {}) {
  const { concursos, escolhido } = await escolherConcurso(concursoPedido);
  if (!escolhido) {
    return { concursos, concursoId: '', totais: { certoErrado: 0, multiplaEscolha: 0, discursiva: 0 }, ultima: { importacao: null }, frentes: [], arvore: [], lista: null };
  }
  const frentes = await listarFrentes(escolhido.id);
  const [totais, ultima, arvore, lista] = await Promise.all([
    contarQuestoesPorTipo(escolhido.id),
    ultimaImportacaoDoTipo(escolhido.id, 'questoes'),
    listarArvore(escolhido.id),
    listarQuestoesDoAdmin({ ...filtros, concursoId: escolhido.id }, frentes),
  ]);
  return { concursos, concursoId: escolhido.id, totais, ultima, frentes, arvore, lista };
}
