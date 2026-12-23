import { AdminAlteradoRes } from '@kofi/contracts';
import { reativarAdmin } from '../../../../../../../servidor/admins/reativar-admin';
import { rotaAdmin } from '../../../../../../../servidor/rotas/rota';

/** Reativar administrador (ADMAUTH-32). */
export const POST = rotaAdmin({
  saida: AdminAlteradoRes,
  executar: ({ sessao, params, ip }) => reativarAdmin({ atorId: sessao.usuarioId, alvoId: String(params.id), ip }),
});
