import { rotaDaUltimaImportacao } from '../../../../../../../servidor/importacao/ultima-importacao';

/** A última importação de questões do concurso, que a tela relê enquanto ela está em andamento (IMPQ-18, IMPQ-19, IMPQ-22). */
export const GET = rotaDaUltimaImportacao('questoes');
