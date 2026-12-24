import type { AssuntoDaArvore } from '@kofi/core';
import { obterPrisma } from '../cliente.js';
import type { Prisma } from '../gerado/prisma/client.js';

type EscopoPrisma = Prisma.assuntosCreateManyInput['escopo_fase'];

/** O valor do CSV (o mesmo do banco) para o nome do enum no Prisma. */
const ESCOPO_PRISMA: Record<string, EscopoPrisma> = {
  '1a_fase_tps': 'a_fase_tps',
  '2a_fase_exclusiva': 'a_fase_exclusiva',
  '1a_e_2a_fase': 'a_e_2a_fase',
};

/** Os ids dos assuntos do concurso pelo código, para ligar cada linha ao pai. */
export async function idsDosAssuntos(tx: Prisma.TransactionClient, concursoId: string): Promise<Map<string, string>> {
  const assuntos = await tx.assuntos.findMany({ where: { concurso_id: concursoId }, select: { id: true, codigo: true } });
  return new Map(assuntos.map(({ id, codigo }) => [codigo, id]));
}

/**
 * Grava um pacote: insere os códigos novos e atualiza os que mudaram, todos com o valor do arquivo
 * (ARVORE-05). Só toca as linhas do pacote, nunca apaga nem mexe em `ativo` (N1). `idsPorCodigo`
 * resolve o pai e recebe os ids inseridos, para o pacote seguinte achar os pais dele.
 */
export async function gravarAssuntosEmPacote(
  tx: Prisma.TransactionClient,
  concursoId: string,
  pacote: readonly AssuntoDaArvore[],
  idsPorCodigo: Map<string, string>,
): Promise<void> {
  const dados = (assunto: AssuntoDaArvore) => {
    const paiId = assunto.pai_codigo === null ? null : idsPorCodigo.get(assunto.pai_codigo);
    if (paiId === undefined) throw new Error(`pai ${assunto.pai_codigo} não gravado antes do filho ${assunto.codigo}`);
    const { pai_codigo: _pai, escopo_fase, ...campos } = assunto;
    return { ...campos, concurso_id: concursoId, pai_id: paiId, escopo_fase: ESCOPO_PRISMA[escopo_fase] };
  };
  const novos = pacote.filter((assunto) => !idsPorCodigo.has(assunto.codigo));
  const inseridos = await tx.assuntos.createManyAndReturn({ data: novos.map(dados), select: { id: true, codigo: true } });
  for (const { id, codigo } of inseridos) idsPorCodigo.set(codigo, id);
  for (const assunto of pacote.filter((linha) => !novos.includes(linha))) {
    await tx.assuntos.update({
      where: { concurso_id_codigo: { concurso_id: concursoId, codigo: assunto.codigo } },
      data: { ...dados(assunto), updated_at: new Date() },
    });
  }
}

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

/**
 * Recalcula a `vw_atlas` com a faixa gravada de cada subtópico (ARVORE-18, ARVORE-21). A view nasce
 * vazia (`WITH NO DATA`) e o Postgres recusa o `CONCURRENTLY` nela; depois da primeira carga, o
 * `CONCURRENTLY` deixa o Atlas legível durante o recálculo.
 */
export async function atualizarAtlas(): Promise<void> {
  const prisma = obterPrisma();
  const [view] = await prisma.$queryRaw<{ populada: boolean }[]>`SELECT ispopulated AS populada FROM pg_matviews WHERE matviewname = 'vw_atlas'`;
  if (view?.populada) await prisma.$executeRaw`REFRESH MATERIALIZED VIEW CONCURRENTLY vw_atlas`;
  else await prisma.$executeRaw`REFRESH MATERIALIZED VIEW vw_atlas`;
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
