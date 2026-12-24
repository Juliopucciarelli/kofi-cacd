import { UltimaImportacaoArvoreReq, UltimaImportacaoArvoreRes } from '@kofi/contracts';
import { ultimaImportacaoArvore } from '../../../../../../../servidor/assuntos/ultima-importacao-arvore';
import { rotaAdmin } from '../../../../../../../servidor/rotas/rota';

/** A última importação da árvore do concurso, que a tela relê enquanto ela está em andamento (ARVORE-25, ARVORE-26). */
export const GET = rotaAdmin({
  entrada: UltimaImportacaoArvoreReq,
  saida: UltimaImportacaoArvoreRes,
  executar: ({ entrada }) => ultimaImportacaoArvore(entrada.concursoId),
});
