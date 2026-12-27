import { emPacotes } from '../importacao/pacotes.js';
import type { ApostilaDaImportacao } from './apostilas.js';

/** Fila do job que grava a importação de apostilas; o web envia e o worker processa (CONTEUDO-08). */
export const FILA_IMPORTAR_APOSTILAS = 'conteudos.importar';

/** Apostilas por pacote: um .md chega a 138 KB, e 500 dariam ~70 MB num pacote (CONTEUDO-08). */
const TAMANHO_PACOTE_APOSTILAS = 50;

/** O que o job grava: todas as válidas, em pacotes de 50; cada uma é classificada no banco ao ser gravada (CONTEUDO-08). */
export function pacotesDeApostilas(validas: readonly ApostilaDaImportacao[]): ApostilaDaImportacao[][] {
  return emPacotes(validas, TAMANHO_PACOTE_APOSTILAS);
}
