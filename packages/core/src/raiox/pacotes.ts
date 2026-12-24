import type { AnaliseRaioX } from './analisar-csv.js';
import type { AssuntoDoRaioX } from './validar-linhas.js';

/** Fila do job que grava a importação do Raio X; o web envia e o worker processa (ARVORE-04). */
export const FILA_IMPORTAR_RAIOX = 'raiox.importar';

/** Linhas por pacote gravado (ARVORE-25). */
const TAMANHO_PACOTE_IMPORTACAO = 500;

/** O que o job grava: as linhas novas e as alteradas, nível por nível (1 → 2 → 3, o pai antes do filho), em pacotes de 500. */
export function pacotesDaImportacao(analise: Pick<AnaliseRaioX, 'novos' | 'alterados'>): AssuntoDoRaioX[][] {
  const aGravar = [...analise.novos, ...analise.alterados].sort((a, b) => a.ordem_edital - b.ordem_edital);
  const pacotes: AssuntoDoRaioX[][] = [];
  for (const nivel of [1, 2, 3]) {
    const doNivel = aGravar.filter((assunto) => assunto.nivel_arvore === nivel);
    for (let inicio = 0; inicio < doNivel.length; inicio += TAMANHO_PACOTE_IMPORTACAO) pacotes.push(doNivel.slice(inicio, inicio + TAMANHO_PACOTE_IMPORTACAO));
  }
  return pacotes;
}
