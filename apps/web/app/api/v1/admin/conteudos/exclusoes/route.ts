import { AcaoEmMassaReq, ExclusaoApostilasRes } from '@kofi/contracts';
import { excluirApostilasDoAdmin } from '../../../../../../servidor/conteudos/em-massa';
import { rotaAdmin } from '../../../../../../servidor/rotas/rota';

/** Exclui em massa as apostilas marcadas; as lidas por alunos são recusadas (ARVORE-50). */
export const POST = rotaAdmin({
  entrada: AcaoEmMassaReq,
  saida: ExclusaoApostilasRes,
  executar: ({ entrada, sessao, ip }) => excluirApostilasDoAdmin(entrada, { id: sessao.usuarioId, ip }),
});
