import { MoverReq, MovimentoRes } from '@kofi/contracts';
import { moverApostilasDoAdmin } from '../../../../../../servidor/conteudos/em-massa';
import { rotaAdmin } from '../../../../../../servidor/rotas/rota';

/** Move em massa as apostilas marcadas para um subtópico do concurso (ARVORE-51, ARVORE-47). */
export const POST = rotaAdmin({
  entrada: MoverReq,
  saida: MovimentoRes,
  executar: ({ entrada, sessao, ip }) => moverApostilasDoAdmin(entrada, { id: sessao.usuarioId, ip }),
});
