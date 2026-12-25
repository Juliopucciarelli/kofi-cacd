import { emPacotes } from '../importacao/pacotes.js';
import type { AnaliseQuestoes } from './analisar-csv.js';
import type { QuestaoDaImportacao } from './validar-linhas.js';

/** Fila do job que grava a importação de questões; o web envia e o worker processa (IMPQ-04). */
export const FILA_IMPORTAR_QUESTOES = 'questoes.importar';

/** O que o job grava: as questões novas e depois as alteradas, em pacotes de 500 (IMPQ-04). */
export function pacotesDeQuestoes(analise: Pick<AnaliseQuestoes, 'novas' | 'alteradas'>): QuestaoDaImportacao[][] {
  return emPacotes([...analise.novas, ...analise.alteradas]);
}
