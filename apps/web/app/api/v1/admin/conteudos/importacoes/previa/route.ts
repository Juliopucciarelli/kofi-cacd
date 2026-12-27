import { ImportacaoApostilasReq, PreviaImportacaoApostilasRes } from '@kofi/contracts';
import { previaImportacaoApostilas } from '../../../../../../../servidor/conteudos/previa-importacao-apostilas';
import { LIMITE_CORPO_IMPORTACAO_BYTES } from '../../../../../../../servidor/importacao/concursos';
import { rotaAdmin } from '../../../../../../../servidor/rotas/rota';

/** Prévia da importação de apostilas: resume os arquivos .md sem gravar nada (CONTEUDO-01, CONTEUDO-07). */
export const POST = rotaAdmin({
  entrada: ImportacaoApostilasReq,
  saida: PreviaImportacaoApostilasRes,
  limiteCorpoBytes: LIMITE_CORPO_IMPORTACAO_BYTES,
  executar: ({ entrada }) => previaImportacaoApostilas(entrada),
});
