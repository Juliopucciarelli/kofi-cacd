import { AcaoEmMassaReq, ExclusaoRaioXRes } from '@kofi/contracts';
import { excluirDoRaioX } from '../../../../../../servidor/raiox/arvore';
import { rotaAdmin } from '../../../../../../servidor/rotas/rota';

/** Exclui em massa os nós do Raio X que nada prende, com o resumo dos excluídos e dos recusados (ARVORE-36). */
export const POST = rotaAdmin({
  entrada: AcaoEmMassaReq,
  saida: ExclusaoRaioXRes,
  executar: ({ entrada, sessao, ip }) => excluirDoRaioX(entrada, { id: sessao.usuarioId, ip }),
});
