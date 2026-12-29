import { obterPrisma } from '@kofi/db';
import { csvDaCarga } from './csv';

const COLUNAS = ['codigo', 'concurso_sigla', 'banca_sigla', 'assuntos_codigos', 'categoria_origem', 'tipo', 'enunciado', 'gabarito', 'classificacao'] as const;

type LinhaTeste = Partial<Record<(typeof COLUNAS)[number], string>> & Record<string, string>;

/** CSV de questões no formato dos arquivos convertidos (BOM, tudo entre aspas, CRLF) com as linhas dadas. */
export function csvQuestoes(linhas: LinhaTeste[]): string {
  return csvDaCarga(COLUNAS, linhas);
}

/** Concurso só do teste com um Raio X de uma frente, um item e os subtópicos (nível 3) dados. */
export async function criarConcursoComSubtopicos(sigla: string, subtopicos: readonly string[] = ['S1']): Promise<string> {
  const prisma = obterPrisma();
  const { id } = await prisma.concursos.create({ data: { sigla, nome: `Concurso ${sigla}` }, select: { id: true } });
  const frente = await prisma.assuntos.create({ data: { concurso_id: id, codigo: `${sigla}-F`, nivel_arvore: 1, nome: 'Frente' } });
  const item = await prisma.assuntos.create({ data: { concurso_id: id, codigo: `${sigla}-I`, nivel_arvore: 2, nome: 'Item', pai_id: frente.id } });
  await prisma.assuntos.createMany({ data: subtopicos.map((codigo) => ({ concurso_id: id, codigo, nivel_arvore: 3, nome: codigo, pai_id: item.id, faixa_incidencia_ref: 'A' })) });
  return id;
}

/** Uma questão certo/errado com o código dado, do concurso da sigla dada. */
export function questaoCertoErrado(codigo: string, sigla = 'CACD'): LinhaTeste {
  return {
    codigo,
    concurso_sigla: sigla,
    banca_sigla: 'CEBRASPE',
    assuntos_codigos: 'S1',
    categoria_origem: 'cacd_oficial',
    tipo: 'certo_errado',
    enunciado: `Enunciado ${codigo}`,
    gabarito: 'C',
    classificacao: 'nuclear_direta',
  };
}

type TipoQuestao = 'certo_errado' | 'multipla_escolha' | 'discursiva';

/** As colunas que a restrição `ck_questoes_por_tipo` pede para cada tipo. */
const CAMPOS_DO_TIPO = {
  certo_errado: { gabarito: 'C' },
  multipla_escolha: { gabarito: 'A', alternativas_me: ['Primeira', 'Segunda'] },
  discursiva: { padrao_resposta: 'Padrão', disciplina: 'HB', tipo_tarefa: 'Dissertação', rubrica_analitica_nc: [], avaliacao_linguistica_banca: {}, cinco_versoes_ancora: [] },
} as const;

type QuestaoTeste = { tipo?: TipoQuestao; ano?: number; ativo?: boolean; enunciado?: string; comentario?: string };

/**
 * Grava uma questão válida do tipo dado, ligada aos subtópicos dados pelo id (o primeiro como principal), direto
 * no banco. Devolve o id.
 */
export async function criarQuestao(concursoId: string, codigo: string, subtopicos: readonly string[], dados: QuestaoTeste = {}): Promise<string> {
  const prisma = obterPrisma();
  const tipo = dados.tipo ?? 'certo_errado';
  const { id } = await prisma.questoes.create({
    data: {
      concurso_id: concursoId,
      codigo,
      categoria_origem: 'cacd_oficial',
      tipo,
      enunciado: dados.enunciado ?? `Enunciado ${codigo}`,
      comentario_cirurgico: dados.comentario ?? null,
      ano: dados.ano ?? null,
      ativo: dados.ativo ?? true,
      ...CAMPOS_DO_TIPO[tipo],
    },
    select: { id: true },
  });
  await prisma.questao_assuntos.createMany({ data: subtopicos.map((assuntoId, posicao) => ({ questao_id: id, assunto_id: assuntoId, principal: posicao === 0 })) });
  return id;
}

/** Quantas linhas há nas tabelas que a importação de questões poderia tocar. */
export async function contarTabelasDaImportacaoDeQuestoes() {
  const prisma = obterPrisma();
  const [questoes, questaoAssuntos, importacoes, auditoria] = await Promise.all([
    prisma.questoes.count(),
    prisma.questao_assuntos.count(),
    prisma.importacoes.count(),
    prisma.auditoria.count(),
  ]);
  return { questoes, questaoAssuntos, importacoes, auditoria };
}
