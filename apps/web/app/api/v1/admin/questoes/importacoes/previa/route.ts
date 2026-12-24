import { ImportacaoReq, PreviaImportacaoQuestoesRes } from '@kofi/contracts';
import { LIMITE_CORPO_IMPORTACAO_BYTES } from '../../../../../../../servidor/importacao/concursos';
import { previaImportacaoQuestoes } from '../../../../../../../servidor/questoes/previa-importacao-questoes';
import { rotaAdmin } from '../../../../../../../servidor/rotas/rota';

/** Prévia da importação de questões: resume o CSV sem gravar nada (IMPQ-03, IMPQ-15, IMPQ-22). */
export const POST = rotaAdmin({
  entrada: ImportacaoReq,
  saida: PreviaImportacaoQuestoesRes,
  limiteCorpoBytes: LIMITE_CORPO_IMPORTACAO_BYTES,
  executar: ({ entrada }) => previaImportacaoQuestoes(entrada),
});
