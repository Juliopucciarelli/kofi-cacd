import { AbrirModalReq, OfertaRes } from '@kofi/contracts';
import { abrirModalDestravamento } from '../../../../../servidor/destravamento/oferta';
import { rotaAluno } from '../../../../../servidor/rotas/rota';

/**
 * Uma abertura do modal de destravamento: grava o evento e devolve os Passaportes à venda para o aluno.
 * É POST porque cada chamada conta uma abertura (CHECKOUT-09 a CHECKOUT-18, CHECKOUT-26).
 */
export const POST = rotaAluno({
  entrada: AbrirModalReq,
  saida: OfertaRes,
  executar: ({ entrada, sessao }) => abrirModalDestravamento({ usuarioId: sessao.usuarioId, pontoBloqueio: entrada.pontoBloqueio }),
});
