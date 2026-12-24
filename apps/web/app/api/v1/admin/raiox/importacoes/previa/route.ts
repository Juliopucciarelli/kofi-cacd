import { ImportacaoReq, PreviaImportacaoRaioXRes } from '@kofi/contracts';
import { LIMITE_CORPO_IMPORTACAO_BYTES } from '../../../../../../../servidor/importacao/concursos';
import { previaImportacaoRaioX } from '../../../../../../../servidor/raiox/previa-importacao-raiox';
import { rotaAdmin } from '../../../../../../../servidor/rotas/rota';

/** Prévia da importação do Raio X: resume o CSV sem gravar nada (ARVORE-01, ARVORE-03, ARVORE-22). */
export const POST = rotaAdmin({
  entrada: ImportacaoReq,
  saida: PreviaImportacaoRaioXRes,
  limiteCorpoBytes: LIMITE_CORPO_IMPORTACAO_BYTES,
  executar: ({ entrada }) => previaImportacaoRaioX(entrada),
});
