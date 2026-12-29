import { contarRaioX, listarArvore } from '@kofi/db';
import { escolherConcurso } from '../importacao/concursos';
import { ultimaImportacaoRaioX } from './ultima-importacao-raiox';

/**
 * O que a página /admin/raiox mostra: os concursos, o escolhido (o CACD quando nenhum vem), os totais
 * dele, a última importação e o Raio X em lista plana para as colunas (ARVORE-01, ARVORE-26, ARVORE-32).
 */
export async function painelRaioX(concursoPedido: string | undefined) {
  const { concursos, escolhido } = await escolherConcurso(concursoPedido);
  if (!escolhido) return { concursos, concursoId: '', totais: { frentes: 0, itens: 0, subtopicos: 0 }, ultima: { importacao: null }, arvore: [] };
  const [totais, ultima, arvore] = await Promise.all([contarRaioX(escolhido.id), ultimaImportacaoRaioX(escolhido.id), listarArvore(escolhido.id)]);
  return { concursos, concursoId: escolhido.id, totais, ultima, arvore };
}
