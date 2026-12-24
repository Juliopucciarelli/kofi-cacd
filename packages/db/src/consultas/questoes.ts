import { obterPrisma } from '../cliente.js';

/** As questões do concurso que a importação compara com o arquivo (IMPQ-02). */
export async function listarQuestoesDoConcurso(concursoId: string): Promise<{ codigo: string }[]> {
  return obterPrisma().questoes.findMany({ where: { concurso_id: concursoId }, select: { codigo: true }, orderBy: { codigo: 'asc' } });
}

/** Total de questões do concurso por tipo: certo/errado e múltipla escolha (IMPQ-01). */
export async function contarQuestoesPorTipo(concursoId: string): Promise<{ certoErrado: number; multiplaEscolha: number }> {
  const grupos = await obterPrisma().questoes.groupBy({ by: ['tipo'], where: { concurso_id: concursoId }, _count: true });
  const doTipo = (tipo: string) => grupos.find((grupo) => grupo.tipo === tipo)?._count ?? 0;
  return { certoErrado: doTipo('certo_errado'), multiplaEscolha: doTipo('multipla_escolha') };
}
