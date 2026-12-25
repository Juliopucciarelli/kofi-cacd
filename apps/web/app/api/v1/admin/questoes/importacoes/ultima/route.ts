import { UltimaImportacaoReq, UltimaImportacaoRes } from '@kofi/contracts';
import { ultimaImportacaoDoTipo } from '../../../../../../../servidor/importacao/ultima-importacao';
import { rotaAdmin } from '../../../../../../../servidor/rotas/rota';

/** A última importação de questões do concurso, que a tela relê enquanto ela está em andamento (IMPQ-18, IMPQ-19, IMPQ-22). */
export const GET = rotaAdmin({
  entrada: UltimaImportacaoReq,
  saida: UltimaImportacaoRes,
  executar: ({ entrada }) => ultimaImportacaoDoTipo(entrada.concursoId, 'questoes'),
});
