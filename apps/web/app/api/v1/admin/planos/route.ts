import { LerPrecosReq, PrecosRes } from '@kofi/contracts';
import { lerPrecosPorConcurso } from '../../../../../servidor/planos/precos';
import { rotaAdmin } from '../../../../../servidor/rotas/rota';

/** O preço cheio dos 2 Passaportes e o desconto do Pix de um concurso (PLANOS-01, PLANOS-13). */
export const GET = rotaAdmin({
  entrada: LerPrecosReq,
  saida: PrecosRes,
  executar: ({ entrada }) => lerPrecosPorConcurso(entrada.concursoId),
});
