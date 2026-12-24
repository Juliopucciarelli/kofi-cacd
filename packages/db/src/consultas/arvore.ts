import type { AssuntoDaArvore } from '@kofi/core';
import { obterPrisma } from '../cliente.js';

/** Os assuntos do concurso com os campos que a importação compara, o pai pelo código, na ordem do edital (ARVORE-02). */
export async function listarAssuntosDoConcurso(concursoId: string): Promise<AssuntoDaArvore[]> {
  return obterPrisma().$queryRaw<AssuntoDaArvore[]>`
    SELECT a.codigo, p.codigo AS pai_codigo, a.nivel_arvore::int AS nivel_arvore, a.ordem, a.ordem_edital, a.nome,
           a.codigo_edital_literal, a.escopo_fase::text AS escopo_fase,
           a.incidencia_2003_2018, a.incidencia_2024_2026, a.incidencia_discursivas,
           a.incidencia_propria::float8 AS incidencia_propria,
           a.incidencia_indice_peso_total::float8 AS incidencia_indice_peso_total,
           a.faixa_incidencia_ref, a.alvo_acerto::int AS alvo_acerto, a.min_respostas::int AS min_respostas,
           a.janela::int AS janela, a.descritor_analitico, a.fronteira_entra, a.fronteira_exclui, a.bibliografia_primaria_md
      FROM assuntos a
      LEFT JOIN assuntos p ON p.id = a.pai_id
     WHERE a.concurso_id = ${concursoId}::uuid
     ORDER BY a.ordem_edital, a.codigo`;
}

/** Totais da árvore do concurso por nível: frentes (1), itens (2) e subtópicos (3) (ARVORE-01). */
export async function contarArvore(concursoId: string): Promise<{ frentes: number; itens: number; subtopicos: number }> {
  const grupos = await obterPrisma().assuntos.groupBy({ by: ['nivel_arvore'], where: { concurso_id: concursoId }, _count: true });
  const doNivel = (nivel: number) => grupos.find((grupo) => grupo.nivel_arvore === nivel)?._count ?? 0;
  return { frentes: doNivel(1), itens: doNivel(2), subtopicos: doNivel(3) };
}

/** Os concursos cadastrados para a escolha do Admin: os ativos primeiro, depois por nome (ARVORE-01). */
export async function listarConcursos(): Promise<{ id: string; sigla: string; nome: string }[]> {
  const concursos = await obterPrisma().concursos.findMany({ select: { id: true, sigla: true, nome: true, status: true } });
  return concursos
    .sort((a, b) => Number(b.status === 'ativo') - Number(a.status === 'ativo') || a.nome.localeCompare(b.nome, 'pt-BR'))
    .map(({ id, sigla, nome }) => ({ id, sigla, nome }));
}
