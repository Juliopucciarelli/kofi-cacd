import { LerPrecosReq, PrecosRes, SalvarPrecosReq } from '@kofi/contracts';
import { lerPrecosPorConcurso, salvarPrecosDoAdmin } from '../../../../../servidor/planos/precos';
import { rotaAdmin } from '../../../../../servidor/rotas/rota';

/** O preço cheio dos 2 Passaportes e o desconto do Pix de um concurso (PLANOS-01, PLANOS-13). */
export const GET = rotaAdmin({
  entrada: LerPrecosReq,
  saida: PrecosRes,
  executar: ({ entrada }) => lerPrecosPorConcurso(entrada.concursoId),
});

/** Grava os preços que o Admin alterou, com a auditoria, e devolve os preços do concurso (PLANOS-04, PLANOS-06, PLANOS-08, PLANOS-13). */
export const PUT = rotaAdmin({
  entrada: SalvarPrecosReq,
  saida: PrecosRes,
  executar: ({ entrada, sessao, ip }) => salvarPrecosDoAdmin(entrada, { id: sessao.usuarioId, ip }),
});
