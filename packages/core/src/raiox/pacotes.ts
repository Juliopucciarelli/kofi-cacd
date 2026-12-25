import { emPacotes } from '../importacao/pacotes.js';
import type { AnaliseRaioX } from './analisar-csv.js';
import type { AssuntoDoRaioX } from './validar-linhas.js';

/** Fila do job que grava a importação do Raio X; o web envia e o worker processa (ARVORE-04). */
export const FILA_IMPORTAR_RAIOX = 'raiox.importar';

/** O que o job grava: as linhas novas e as alteradas, nível por nível (1 → 2 → 3, o pai antes do filho), em pacotes de 500. */
export function pacotesDaImportacao(analise: Pick<AnaliseRaioX, 'novos' | 'alterados'>): AssuntoDoRaioX[][] {
  const aGravar = [...analise.novos, ...analise.alterados].sort((a, b) => a.ordem_edital - b.ordem_edital);
  return [1, 2, 3].flatMap((nivel) => emPacotes(aGravar.filter((assunto) => assunto.nivel_arvore === nivel)));
}
