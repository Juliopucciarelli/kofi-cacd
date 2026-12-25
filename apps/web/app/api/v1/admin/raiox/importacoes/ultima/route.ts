import { UltimaImportacaoReq, UltimaImportacaoRes } from '@kofi/contracts';
import { ultimaImportacaoRaioX } from '../../../../../../../servidor/raiox/ultima-importacao-raiox';
import { rotaAdmin } from '../../../../../../../servidor/rotas/rota';

/** A última importação do Raio X do concurso, que a tela relê enquanto ela está em andamento (ARVORE-25, ARVORE-26). */
export const GET = rotaAdmin({
  entrada: UltimaImportacaoReq,
  saida: UltimaImportacaoRes,
  executar: ({ entrada }) => ultimaImportacaoRaioX(entrada.concursoId),
});
