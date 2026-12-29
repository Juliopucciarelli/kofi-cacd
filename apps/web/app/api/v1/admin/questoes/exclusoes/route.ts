import { AcaoEmMassaReq, ExclusaoQuestoesRes } from '@kofi/contracts';
import { excluirQuestoesDoAdmin } from '../../../../../../servidor/questoes/em-massa';
import { rotaAdmin } from '../../../../../../servidor/rotas/rota';

/** Exclui em massa as questões marcadas: apaga as sem uso e desativa as em uso (ARVORE-44). */
export const POST = rotaAdmin({
  entrada: AcaoEmMassaReq,
  saida: ExclusaoQuestoesRes,
  executar: ({ entrada, sessao, ip }) => excluirQuestoesDoAdmin(entrada, { id: sessao.usuarioId, ip }),
});
