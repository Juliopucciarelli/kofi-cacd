import type { QuestaoDaImportacao, ReferenciasImportacao } from '@kofi/core';
import { obterPrisma } from '../cliente.js';

/** O que a validação da importação confere no banco: a sigla do concurso, os subtópicos (nível 3), as bancas e os editais do concurso (IMPQ-12). */
export async function lerReferenciasImportacao(concursoId: string): Promise<ReferenciasImportacao> {
  const prisma = obterPrisma();
  const [concurso, subtopicos, bancas, editais] = await Promise.all([
    prisma.concursos.findUniqueOrThrow({ where: { id: concursoId }, select: { sigla: true } }),
    prisma.assuntos.findMany({ where: { concurso_id: concursoId, nivel_arvore: 3 }, select: { codigo: true } }),
    prisma.bancas.findMany({ select: { id: true, sigla: true } }),
    prisma.editais.findMany({ where: { concurso_id: concursoId }, select: { id: true, numero: true } }),
  ]);
  return {
    siglaConcurso: concurso.sigla,
    subtopicos: new Set(subtopicos.map(({ codigo }) => codigo)),
    bancas: new Map(bancas.map(({ id, sigla }) => [sigla, id])),
    editais: new Map(editais.map(({ id, numero }) => [numero, id])),
  };
}

/**
 * As questões do concurso como a importação as compara com o arquivo (IMPQ-02, IMPQ-09): banca e edital
 * pelos códigos, subtópicos com o principal primeiro e os demais por código, a data como `AAAA-MM-DD` e
 * `valor_pontos` como número. Só o servidor chama: traz as colunas sigilosas da discursiva (N6).
 */
export async function listarQuestoesDoConcurso(concursoId: string): Promise<QuestaoDaImportacao[]> {
  return obterPrisma().$queryRaw<QuestaoDaImportacao[]>`
    SELECT q.codigo, b.sigla AS banca_sigla, e.numero AS edital_numero,
           COALESCE((SELECT array_agg(a.codigo ORDER BY qa.principal DESC, a.codigo)
                       FROM questao_assuntos qa JOIN assuntos a ON a.id = qa.assunto_id
                      WHERE qa.questao_id = q.id), '{}') AS assuntos_codigos,
           q.grupo_tronco, q.categoria_origem::text AS categoria_origem, q.ano::int AS ano, q.fase, q.caderno,
           q.questao_fonte, q.numero_item, q.tipo::text AS tipo, q.texto_base, q.referencia_texto_base, q.comando,
           q.enunciado, q.alternativas_me, q.imagens_media, q.gabarito, q.comentario_legado, q.comentario_cirurgico,
           q.ancoragem_obra_ou_norma, q.dificuldade::int AS dificuldade, q.classificacao::text AS classificacao,
           q.nivel::text AS nivel, q.exclusiva_simulado, q.status_triagem, q.status_vigencia,
           to_char(q.data_avaliacao_vigencia, 'YYYY-MM-DD') AS data_avaliacao_vigencia, q.anulada, q.ativo,
           q.padrao_resposta, q.disciplina, q.tipo_tarefa, q.idioma_resposta, q.limite_oficial,
           q.valor_pontos::float8 AS valor_pontos, q.nota_atualizacao_2026, q.rubrica_analitica_nc,
           q.avaliacao_linguistica_banca, q.cinco_versoes_ancora
      FROM questoes q
      LEFT JOIN bancas b ON b.id = q.banca_id
      LEFT JOIN editais e ON e.id = q.edital_id
     WHERE q.concurso_id = ${concursoId}::uuid
     ORDER BY q.codigo`;
}

/** Total de questões do concurso por tipo: certo/errado, múltipla escolha e discursiva (IMPQ-01). */
export async function contarQuestoesPorTipo(concursoId: string): Promise<{ certoErrado: number; multiplaEscolha: number; discursiva: number }> {
  const grupos = await obterPrisma().questoes.groupBy({ by: ['tipo'], where: { concurso_id: concursoId }, _count: true });
  const doTipo = (tipo: string) => grupos.find((grupo) => grupo.tipo === tipo)?._count ?? 0;
  return { certoErrado: doTipo('certo_errado'), multiplaEscolha: doTipo('multipla_escolha'), discursiva: doTipo('discursiva') };
}
