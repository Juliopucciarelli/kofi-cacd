import type { AssuntoDoRaioX } from '@kofi/core';
import type { AcaoEmMassaReq, ExclusaoRaioXRes, NoDoRaioX, Recusado } from '@kofi/contracts';
import { obterPrisma } from '../cliente.js';
import { Prisma } from '../gerado/prisma/client.js';
import { registrarAuditoria } from './auditoria.js';
import { travarImportacoesDoConcurso } from './travas.js';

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
  pacote: readonly AssuntoDoRaioX[],
  idsPorCodigo: Map<string, string>,
): Promise<void> {
  const dados = (assunto: AssuntoDoRaioX) => {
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
export async function listarAssuntosDoConcurso(concursoId: string): Promise<AssuntoDoRaioX[]> {
  return obterPrisma().$queryRaw<AssuntoDoRaioX[]>`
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

/**
 * O Raio X do concurso em lista plana, na ordem da importação, cada nó com as questões e as apostilas
 * ligadas a ele (ARVORE-32, ARVORE-33).
 */
export async function listarArvore(concursoId: string): Promise<NoDoRaioX[]> {
  return obterPrisma().$queryRaw<NoDoRaioX[]>`
    SELECT a.id::text AS id, a.pai_id::text AS "paiId", a.codigo, a.nome, a.nivel_arvore::int AS nivel,
           (SELECT count(*)::int FROM questao_assuntos qa WHERE qa.assunto_id = a.id) AS questoes,
           (SELECT count(*)::int FROM conteudo_assuntos ca WHERE ca.assunto_id = a.id) AS apostilas
      FROM assuntos a
     WHERE a.concurso_id = ${concursoId}::uuid
     ORDER BY a.ordem_edital, a.codigo`;
}

type Referencia = { tabela: string; coluna: string };

/** Os vínculos de questão e apostila: com um deles, o nó é recusado com "Tem questões ou apostilas." (ARVORE-37). */
const VINCULOS_DE_CONTEUDO: readonly Referencia[] = [
  { tabela: 'questao_assuntos', coluna: 'assunto_id' },
  { tabela: 'conteudo_assuntos', coluna: 'assunto_id' },
];

/**
 * Todas as outras tabelas que apontam para `assuntos`, quase todas com `ON DELETE CASCADE`: com uma linha
 * em qualquer delas, o nó é recusado com "Tem dados ligados." e nada de aluno sai junto (ARVORE-37, N1).
 * Um teste confere esta lista, a de cima e `assuntos.pai_id` contra o `pg_constraint`.
 */
export const REFERENCIAS_DE_ASSUNTO: readonly Referencia[] = [
  ...VINCULOS_DE_CONTEUDO,
  { tabela: 'alerta_vinculos', coluna: 'assunto_id' },
  { tabela: 'atualidades_assuntos', coluna: 'assunto_id' },
  { tabela: 'base_conhecimento', coluna: 'assunto_id' },
  { tabela: 'base_conhecimento_eventos', coluna: 'assunto_id' },
  { tabela: 'caderno_erros', coluna: 'assunto_id' },
  { tabela: 'caderno_notas', coluna: 'assunto_id' },
  { tabela: 'edital_assuntos', coluna: 'assunto_id' },
  { tabela: 'flashcards_cartoes', coluna: 'assunto_id' },
  { tabela: 'tarefas', coluna: 'assunto_id' },
];

const DADOS_LIGADOS = REFERENCIAS_DE_ASSUNTO.filter((referencia) => !VINCULOS_DE_CONTEUDO.includes(referencia));

/** `EXISTS` em alguma das tabelas, pela coluna que aponta para o id. Os nomes vêm das listas acima, nunca do pedido. */
function existeEm(referencias: readonly Referencia[], id: string): Prisma.Sql {
  return Prisma.join(
    referencias.map(({ tabela, coluna }) => Prisma.sql`EXISTS (SELECT 1 FROM ${Prisma.raw(tabela)} WHERE ${Prisma.raw(coluna)} = ${id}::uuid)`),
    ' OR ',
  );
}

/** Por que o nó não pode sair, na ordem de ARVORE-37, ou nulo quando nada o prende. */
async function motivoParaFicar(tx: Prisma.TransactionClient, id: string): Promise<Recusado['motivo'] | null> {
  const [uso] = await tx.$queryRaw<{ filhos: boolean; vinculos: boolean; dados: boolean }[]>`
    SELECT EXISTS (SELECT 1 FROM assuntos WHERE pai_id = ${id}::uuid) AS filhos,
           (${existeEm(VINCULOS_DE_CONTEUDO, id)}) AS vinculos,
           (${existeEm(DADOS_LIGADOS, id)}) AS dados`;
  if (uso?.filhos) return 'tem_filhos';
  if (uso?.vinculos) return 'tem_questoes_ou_apostilas';
  if (uso?.dados) return 'tem_dados';
  return null;
}

/** Quem fez a ação, para a auditoria (ARVORE-39). */
type Ator = { id: string; ip: string | null };

type NoTravado = { id: string; codigo: string; nome: string; nivel: number };

/**
 * Exclui os nós marcados que nada prende, numa transação só (ARVORE-36, ARVORE-37, Q8). A trava das
 * importações do concurso vem primeiro (Q14); depois os nós do concurso, em ordem de id (`FOR UPDATE`). O id
 * que não volta é recusado como `nao_encontrado` (ARVORE-54). Os nós vão do nível 3 para o 1, então o pai cujos
 * filhos marcados saíram antes já não tem filho quando chega a vez dele. Cada nó excluído grava
 * `assuntos.excluido` com código, nome e nível (ARVORE-39). A `vw_atlas` fica para quem chama, fora da transação.
 */
export async function excluirAssuntos(pedido: AcaoEmMassaReq, ator: Ator): Promise<ExclusaoRaioXRes> {
  return obterPrisma().$transaction(async (tx) => {
    await travarImportacoesDoConcurso(tx, pedido.concursoId);
    const travados = await tx.$queryRaw<NoTravado[]>`
      SELECT id::text AS id, codigo, nome, nivel_arvore::int AS nivel
        FROM assuntos
       WHERE concurso_id = ${pedido.concursoId}::uuid AND id = ANY(${pedido.ids}::uuid[])
       ORDER BY id
         FOR UPDATE`;
    const achados = new Set(travados.map(({ id }) => id));
    const recusados: Recusado[] = pedido.ids.filter((id) => !achados.has(id)).map((id) => ({ id, codigo: null, motivo: 'nao_encontrado' }));
    let excluidos = 0;
    for (const no of [...travados].sort((a, b) => b.nivel - a.nivel)) {
      const motivo = await motivoParaFicar(tx, no.id);
      if (motivo) {
        recusados.push({ id: no.id, codigo: no.codigo, motivo });
        continue;
      }
      await tx.assuntos.delete({ where: { id: no.id } });
      await registrarAuditoria(tx, {
        atorId: ator.id,
        acao: 'assuntos.excluido',
        entidade: 'assuntos',
        entidadeId: no.id,
        antes: { codigo: no.codigo, nome: no.nome, nivel: no.nivel },
        depois: null,
        ip: ator.ip,
      });
      excluidos += 1;
    }
    return { excluidos, recusados };
  });
}

/** Totais do Raio X do concurso por nível: frentes (1), itens (2) e subtópicos (3) (ARVORE-01). */
export async function contarRaioX(concursoId: string): Promise<{ frentes: number; itens: number; subtopicos: number }> {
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
