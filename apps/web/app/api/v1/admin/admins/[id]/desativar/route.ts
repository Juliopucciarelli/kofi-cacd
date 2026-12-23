import { AdminAlteradoRes } from '@kofi/contracts';
import { desativarAdmin } from '../../../../../../../servidor/admins/desativar-admin';
import { rotaAdmin } from '../../../../../../../servidor/rotas/rota';

/** Desativar administrador (ADMAUTH-31, ADMAUTH-33, ADMAUTH-34, ADMAUTH-51). */
export const POST = rotaAdmin({
  saida: AdminAlteradoRes,
  executar: ({ sessao, params, ip }) => desativarAdmin({ atorId: sessao.usuarioId, alvoId: String(params.id), ip }),
});
