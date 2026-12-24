import type { LinhaCsv } from '../importacao/ler-csv.js';

export interface AnaliseQuestoes {
  /** Linhas cujo código ainda não está no concurso. */
  novas: number;
}

/** Compara o CSV lido com as questões do concurso, sem gravar nada (IMPQ-03). */
export function analisarCsvQuestoes(linhas: readonly LinhaCsv[], existentes: readonly { codigo: string }[]): AnaliseQuestoes {
  const doBanco = new Set(existentes.map(({ codigo }) => codigo));
  return { novas: linhas.filter((linha) => !doBanco.has((linha.valores.codigo ?? '').trim())).length };
}
