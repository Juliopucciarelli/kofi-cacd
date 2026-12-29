import type { ListaApostilasReq } from '@kofi/contracts';
import { listarArvore, listarFrentes } from '@kofi/db';
import { escolherConcurso } from '../importacao/concursos';
import { ultimaImportacaoDoTipo } from '../importacao/ultima-importacao';
import { listarApostilasDoAdmin } from './lista-apostilas';

/**
 * O que a página /admin/conteudos mostra: os concursos, o escolhido (o CACD quando nenhum vem), a última
 * importação de apostilas dele, as frentes do Raio X para o filtro, o Raio X inteiro para o modal "Mover" e a
 * página da lista com os filtros da URL (CONTEUDO-01, CONTEUDO-15 a CONTEUDO-17, ADMIMP-15, ARVORE-51).
 */
export async function painelConteudos(concursoPedido: string | undefined, filtros: Omit<ListaApostilasReq, 'concursoId'> = {}) {
  const { concursos, escolhido } = await escolherConcurso(concursoPedido);
  if (!escolhido) return { concursos, concursoId: '', ultima: { importacao: null }, frentes: [], arvore: [], lista: null };
  const frentes = await listarFrentes(escolhido.id);
  const [ultima, arvore, lista] = await Promise.all([
    ultimaImportacaoDoTipo(escolhido.id, 'conteudos'),
    listarArvore(escolhido.id),
    listarApostilasDoAdmin({ ...filtros, concursoId: escolhido.id }, frentes),
  ]);
  return { concursos, concursoId: escolhido.id, ultima, frentes, arvore, lista };
}
