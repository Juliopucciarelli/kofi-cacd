import { rotaDaUltimaImportacao } from '../../../../../../../servidor/importacao/ultima-importacao';

/** A última importação de apostilas do concurso, que a tela relê enquanto ela está em andamento (CONTEUDO-08, CONTEUDO-15). */
export const GET = rotaDaUltimaImportacao('conteudos');
