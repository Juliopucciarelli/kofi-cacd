import type { ListaApostilasReq } from '@kofi/contracts';
import { escolherConcurso } from '../importacao/concursos';
import { ultimaImportacaoDoTipo } from '../importacao/ultima-importacao';
import { listarApostilasDoAdmin } from './lista-apostilas';

/**
 * O que a página /admin/conteudos mostra: os concursos, o escolhido (o CACD quando nenhum vem), a última
 * importação de apostilas dele e a página da lista com os filtros da URL (CONTEUDO-01, CONTEUDO-15 a CONTEUDO-17).
 */
export async function painelConteudos(concursoPedido: string | undefined, filtros: Omit<ListaApostilasReq, 'concursoId'> = {}) {
  const { concursos, escolhido } = await escolherConcurso(concursoPedido);
  if (!escolhido) return { concursos, concursoId: '', ultima: { importacao: null }, lista: null };
  const [ultima, lista] = await Promise.all([
    ultimaImportacaoDoTipo(escolhido.id, 'conteudos'),
    listarApostilasDoAdmin({ ...filtros, concursoId: escolhido.id }),
  ]);
  return { concursos, concursoId: escolhido.id, ultima, lista };
}
