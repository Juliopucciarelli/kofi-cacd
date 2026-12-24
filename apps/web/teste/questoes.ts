import { obterPrisma } from '@kofi/db';
import { csvDaCarga } from './csv';

const COLUNAS = ['codigo', 'concurso_sigla', 'banca_sigla', 'assuntos_codigos', 'categoria_origem', 'tipo', 'enunciado', 'gabarito', 'classificacao'] as const;

type LinhaTeste = Partial<Record<(typeof COLUNAS)[number], string>> & Record<string, string>;

/** CSV de questões no formato dos arquivos convertidos (BOM, tudo entre aspas, CRLF) com as linhas dadas. */
export function csvQuestoes(linhas: LinhaTeste[]): string {
  return csvDaCarga(COLUNAS, linhas);
}

/** Uma questão certo/errado com o código dado. */
export function questaoCertoErrado(codigo: string): LinhaTeste {
  return {
    codigo,
    concurso_sigla: 'CACD',
    banca_sigla: 'CEBRASPE',
    assuntos_codigos: 'S1',
    categoria_origem: 'cacd_oficial',
    tipo: 'certo_errado',
    enunciado: `Enunciado ${codigo}`,
    gabarito: 'C',
    classificacao: 'nuclear_direta',
  };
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
