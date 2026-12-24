import { LIMITE_LINHAS_IMPORTACAO_QUESTOES } from '../constantes.js';
import { type LeituraCsv, lerCsv } from '../importacao/ler-csv.js';

/** Colunas sem as quais o arquivo inteiro é recusado; as demais são opcionais (Q9, IMPQ-15). */
const COLUNAS_OBRIGATORIAS_QUESTOES = [
  'codigo',
  'concurso_sigla',
  'banca_sigla',
  'assuntos_codigos',
  'categoria_origem',
  'tipo',
  'enunciado',
  'gabarito',
  'classificacao',
] as const;

/** Lê o CSV de questões: até 20.000 linhas, as colunas obrigatórias, o texto exato e sem o BOM (IMPQ-15, IMPQ-17). */
export function lerCsvQuestoes(texto: string): LeituraCsv {
  return lerCsv(texto, { colunasObrigatorias: COLUNAS_OBRIGATORIAS_QUESTOES, maximoLinhas: LIMITE_LINHAS_IMPORTACAO_QUESTOES });
}
