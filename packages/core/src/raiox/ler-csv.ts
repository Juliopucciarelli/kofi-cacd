import { type LeituraCsv, lerCsv } from '../importacao/ler-csv.js';

export type { LeituraCsv, LinhaCsv } from '../importacao/ler-csv.js';

/** Colunas sem as quais o arquivo inteiro é recusado (ARVORE-15). */
export const COLUNAS_OBRIGATORIAS_RAIOX = ['codigo', 'pai_codigo', 'nivel_arvore', 'ordem', 'nome', 'faixa_incidencia_ref'] as const;

/** Lê o CSV do Raio X (ARVORE-15): sem máximo de linhas. */
export function lerCsvRaioX(texto: string): LeituraCsv {
  return lerCsv(texto, { colunasObrigatorias: COLUNAS_OBRIGATORIAS_RAIOX });
}
