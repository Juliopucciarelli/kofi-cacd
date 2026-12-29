import { MoverReq, MovimentoRes } from '@kofi/contracts';
import { moverQuestoesDoAdmin } from '../../../../../../servidor/questoes/em-massa';
import { rotaAdmin } from '../../../../../../servidor/rotas/rota';

/** Move em massa as questões marcadas para um subtópico do concurso (ARVORE-46, ARVORE-47). */
export const POST = rotaAdmin({
  entrada: MoverReq,
  saida: MovimentoRes,
  executar: ({ entrada, sessao, ip }) => moverQuestoesDoAdmin(entrada, { id: sessao.usuarioId, ip }),
});
