import { type AnaliseQuestoes, pacotesDeQuestoes, type QuestaoDaImportacao, type ReferenciasImportacao } from '@kofi/core';
import { obterPrisma } from '../cliente.js';
import { Prisma } from '../gerado/prisma/client.js';
import { registrarAuditoria } from './auditoria.js';
import { trechoSemAcento } from './busca.js';
import { erroSemConteudo, gravarImportacao } from './importacoes.js';

/** O que a gravação lê dentro da transação, depois da trava (R1, R2): os ids pelos códigos do arquivo. */
interface ContextoGravacao {
  subtopicoIdPorCodigo: Map<string, string>;
  /** A discursiva tem gabarito nulo; trocar o tipo conta como trocar o gabarito (Q28). */
  questaoPorCodigo: Map<string, { id: string; versao: number; gabarito: string | null }>;
  bancaIdPorSigla: Map<string, string>;
  editalIdPorNumero: Map<string, string>;
}

async function lerContextoGravacao(tx: Prisma.TransactionClient, concursoId: string): Promise<ContextoGravacao> {
  const [subtopicos, questoes, bancas, editais] = await Promise.all([
    tx.assuntos.findMany({ where: { concurso_id: concursoId, nivel_arvore: 3 }, select: { id: true, codigo: true } }),
    tx.questoes.findMany({ where: { concurso_id: concursoId }, select: { id: true, codigo: true, versao: true, gabarito: true } }),
    tx.bancas.findMany({ select: { id: true, sigla: true } }),
    tx.editais.findMany({ where: { concurso_id: concursoId }, select: { id: true, numero: true } }),
  ]);
  return {
    subtopicoIdPorCodigo: new Map(subtopicos.map(({ id, codigo }) => [codigo, id])),
    questaoPorCodigo: new Map(questoes.map(({ id, codigo, versao, gabarito }) => [codigo, { id, versao, gabarito }])),
    bancaIdPorSigla: new Map(bancas.map(({ id, sigla }) => [sigla, id])),
    editalIdPorNumero: new Map(editais.map(({ id, numero }) => [numero, id])),
  };
}

/** A JSON da discursiva; `NULL` no banco quando vazia (a objetiva). */
const json = (valor: unknown): Prisma.InputJsonValue | typeof Prisma.DbNull => (valor === null || valor === undefined ? Prisma.DbNull : (valor as Prisma.InputJsonValue));

/** Os ids de um código que a validação já conferiu; faltar um aqui é o banco ter mudado depois da análise. */
function idDe(mapa: ReadonlyMap<string, string>, codigo: string | null, oQue: string): string | null {
  if (codigo === null) return null;
  const id = mapa.get(codigo);
  if (id === undefined) throw new Error(`${oQue} ${codigo} não existe mais no concurso`);
  return id;
}

/** A linha com os nomes e tipos de `questoes`; toda coluna vai explícita, inclusive os nulos (IMPQ-05, IMPQ-27). */
function dadosDaQuestao(questao: QuestaoDaImportacao, concursoId: string, contexto: ContextoGravacao) {
  const { banca_sigla, edital_numero, assuntos_codigos: _subtopicos, data_avaliacao_vigencia, alternativas_me, ...campos } = questao;
  return {
    ...campos,
    concurso_id: concursoId,
    banca_id: idDe(contexto.bancaIdPorSigla, banca_sigla, 'banca'),
    edital_id: idDe(contexto.editalIdPorNumero, edital_numero, 'edital'),
    data_avaliacao_vigencia: data_avaliacao_vigencia === null ? null : new Date(`${data_avaliacao_vigencia}T00:00:00Z`),
    alternativas_me: json(alternativas_me),
    rubrica_analitica_nc: json(questao.rubrica_analitica_nc),
    avaliacao_linguistica_banca: json(questao.avaliacao_linguistica_banca),
    cinco_versoes_ancora: json(questao.cinco_versoes_ancora),
  };
}

/** Um gabarito trocado por uma questão existente, para a auditoria (IMPQ-24). */
interface GabaritoTrocadoGravado {
  codigo: string;
  questaoId: string;
  anterior: string | null;
  novo: string | null;
  versao: number;
}

/**
 * Grava um pacote: insere as questões novas, atualiza as que mudaram com o valor do arquivo, inclusive o
 * tipo (Q28), e troca os subtópicos de cada uma pelos do arquivo, o primeiro como principal (IMPQ-05,
 * IMPQ-11, IMPQ-27). A questão existente cujo gabarito muda ganha `versao + 1` (IMPQ-10); a discursiva
 * não tem gabarito, então duas discursivas não mudam a versão. Só toca as questões do pacote; nunca
 * apaga questão nem mexe nas ausentes (N1). Um subtópico que sumiu do Raio X depois da análise desfaz a
 * transação inteira (N2).
 */
async function gravarQuestoesEmPacote(
  tx: Prisma.TransactionClient,
  concursoId: string,
  pacote: readonly QuestaoDaImportacao[],
  contexto: ContextoGravacao,
): Promise<GabaritoTrocadoGravado[]> {
  const vinculos = pacote.map((questao) => questao.assuntos_codigos.map((codigo) => idDe(contexto.subtopicoIdPorCodigo, codigo, 'subtópico') ?? ''));
  const novas = pacote.filter((questao) => !contexto.questaoPorCodigo.has(questao.codigo));
  const inseridas = await tx.questoes.createManyAndReturn({ data: novas.map((questao) => dadosDaQuestao(questao, concursoId, contexto)), select: { id: true, codigo: true } });
  for (const { id, codigo } of inseridas) contexto.questaoPorCodigo.set(codigo, { id, versao: 1, gabarito: null });
  const trocados: GabaritoTrocadoGravado[] = [];
  for (const questao of pacote.filter((linha) => !novas.includes(linha))) {
    const atual = contexto.questaoPorCodigo.get(questao.codigo);
    if (!atual) continue;
    const trocou = atual.gabarito !== questao.gabarito;
    const versao = trocou ? atual.versao + 1 : atual.versao;
    await tx.questoes.update({ where: { id: atual.id }, data: { ...dadosDaQuestao(questao, concursoId, contexto), versao, updated_at: new Date() } });
    if (trocou) trocados.push({ codigo: questao.codigo, questaoId: atual.id, anterior: atual.gabarito, novo: questao.gabarito, versao });
  }
  const ids = pacote.map((questao) => contexto.questaoPorCodigo.get(questao.codigo)?.id ?? '');
  await tx.questao_assuntos.deleteMany({ where: { questao_id: { in: ids } } });
  await tx.questao_assuntos.createMany({
    data: ids.flatMap((questaoId, i) => (vinculos[i] ?? []).map((assuntoId, posicao) => ({ questao_id: questaoId, assunto_id: assuntoId, principal: posicao === 0 }))),
  });
  return trocados;
}

/** Uma linha `questoes.gabarito_alterado` por gabarito trocado, em nome do Admin que confirmou, na transação da gravação (IMPQ-24). */
async function auditarGabaritosTrocados(tx: Prisma.TransactionClient, importacaoId: string, trocados: readonly GabaritoTrocadoGravado[]): Promise<void> {
  if (trocados.length === 0) return;
  const { admin_id: atorId } = await tx.importacoes.findUniqueOrThrow({ where: { id: importacaoId }, select: { admin_id: true } });
  for (const trocado of trocados) {
    await registrarAuditoria(tx, {
      atorId,
      acao: 'questoes.gabarito_alterado',
      entidade: 'questoes',
      entidadeId: trocado.questaoId,
      antes: { codigo: trocado.codigo, gabarito: trocado.anterior, versao: trocado.versao - 1 },
      depois: { codigo: trocado.codigo, gabarito: trocado.novo, versao: trocado.versao },
      ip: null,
    });
  }
}

/**
 * Grava a importação de questões numa transação só (IMPQ-04). O erro do banco sai só com o código, sem
 * `meta` nem `detail`, que trazem a linha recusada e com ela o padrão de resposta (R13, N6).
 */
export async function gravarImportacaoQuestoes(
  importacao: { id: string; concursoId: string },
  analise: AnaliseQuestoes,
  aoAvancar: (pacotesProcessados: number) => Promise<void>,
): Promise<void> {
  const trocados: GabaritoTrocadoGravado[] = [];
  try {
    await gravarImportacao({
      importacao,
      tipo: 'questoes',
      pacotes: pacotesDeQuestoes(analise),
      contagens: { criados: analise.novas.length, alterados: analise.alteradas.length, mantidos: analise.iguais, recusados: analise.recusadas.length },
      recusadas: analise.recusadas,
      abrirGravacao: async (tx) => {
        const contexto = await lerContextoGravacao(tx, importacao.concursoId);
        return async (pacote) => {
          trocados.push(...(await gravarQuestoesEmPacote(tx, importacao.concursoId, pacote, contexto)));
        };
      },
      antesDeConcluir: (tx) => auditarGabaritosTrocados(tx, importacao.id, trocados),
      aoAvancar,
    });
  } catch (erro) {
    // IMPQ-30: sem o padrão de resposta no log.
    throw erroSemConteudo(erro, 'das questões');
  }
}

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

export type QuestaoDaLista = {
  id: string;
  codigo: string;
  tipo: 'certo_errado' | 'multipla_escolha' | 'discursiva';
  subtopico: string | null;
  ano: number | null;
  ativa: boolean;
};

type FiltrosQuestoes = {
  concursoId: string;
  pagina: number;
  porPagina: number;
  /** Só as questões cujo subtópico principal está sob esta frente (nível 1). */
  frenteId?: string;
  tipo?: QuestaoDaLista['tipo'];
  ativa?: boolean;
  /** Trecho do código ou do enunciado; `%`, `_` e `\` valem como letras. */
  q?: string;
};

/**
 * Uma página das questões do concurso, em ordem de código, e o total com os mesmos filtros: frente do
 * subtópico principal, tipo, situação e o trecho no código ou no enunciado, sem diferença de maiúsculas e
 * acentos (ARVORE-40). Só as colunas da lista: o enunciado filtra, mas não sai.
 */
export async function listarQuestoes(filtros: FiltrosQuestoes): Promise<{ linhas: QuestaoDaLista[]; total: number }> {
  const condicoes = [Prisma.sql`q.concurso_id = ${filtros.concursoId}::uuid`];
  if (filtros.tipo) condicoes.push(Prisma.sql`q.tipo = ${filtros.tipo}::tipo_questao`);
  if (filtros.ativa !== undefined) condicoes.push(Prisma.sql`q.ativo = ${filtros.ativa}`);
  if (filtros.frenteId) {
    // O principal é um subtópico (nível 3); o pai dele é o item, e o pai do item é a frente.
    condicoes.push(Prisma.sql`EXISTS (
      SELECT 1 FROM questao_assuntos qa
        JOIN assuntos s ON s.id = qa.assunto_id
        JOIN assuntos i ON i.id = s.pai_id
       WHERE qa.questao_id = q.id AND qa.principal AND i.pai_id = ${filtros.frenteId}::uuid)`);
  }
  if (filtros.q) condicoes.push(trechoSemAcento(Prisma.sql`q.codigo || ' ' || q.enunciado`, filtros.q));
  const onde = Prisma.join(condicoes, ' AND ');
  const prisma = obterPrisma();
  const [linhas, [contagem]] = await Promise.all([
    prisma.$queryRaw<QuestaoDaLista[]>`
      SELECT q.id::text AS id, q.codigo, q.tipo::text AS tipo, q.ano::int AS ano, q.ativo AS ativa,
             (SELECT a.codigo FROM questao_assuntos qa JOIN assuntos a ON a.id = qa.assunto_id
               WHERE qa.questao_id = q.id AND qa.principal LIMIT 1) AS subtopico
        FROM questoes q
       WHERE ${onde}
       ORDER BY q.codigo
       LIMIT ${filtros.porPagina}::int OFFSET ${(filtros.pagina - 1) * filtros.porPagina}::int`,
    prisma.$queryRaw<{ total: number }[]>`SELECT count(*)::int AS total FROM questoes q WHERE ${onde}`,
  ]);
  return { linhas, total: contagem?.total ?? 0 };
}

/** Total de questões do concurso por tipo: certo/errado, múltipla escolha e discursiva (IMPQ-01). */
export async function contarQuestoesPorTipo(concursoId: string): Promise<{ certoErrado: number; multiplaEscolha: number; discursiva: number }> {
  const grupos = await obterPrisma().questoes.groupBy({ by: ['tipo'], where: { concurso_id: concursoId }, _count: true });
  const doTipo = (tipo: string) => grupos.find((grupo) => grupo.tipo === tipo)?._count ?? 0;
  return { certoErrado: doTipo('certo_errado'), multiplaEscolha: doTipo('multipla_escolha'), discursiva: doTipo('discursiva') };
}
