import { ImportacaoArvoreReq, PreviaImportacaoArvoreRes } from '@kofi/contracts';
import { LIMITE_CORPO_IMPORTACAO_BYTES, previaImportacaoArvore } from '../../../../../../../servidor/assuntos/previa-importacao-arvore';
import { rotaAdmin } from '../../../../../../../servidor/rotas/rota';

/** Prévia da importação da árvore: resume o CSV sem gravar nada (ARVORE-01, ARVORE-03, ARVORE-22). */
export const POST = rotaAdmin({
  entrada: ImportacaoArvoreReq,
  saida: PreviaImportacaoArvoreRes,
  limiteCorpoBytes: LIMITE_CORPO_IMPORTACAO_BYTES,
  executar: ({ entrada }) => previaImportacaoArvore(entrada),
});
