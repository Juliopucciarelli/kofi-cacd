import { AmbienteWeb, ConvidarAdminReq, ConviteCriadoRes, lerAmbiente } from '@kofi/contracts';
import { convidarAdmin } from '../../../../../servidor/admins/convidar-admin';
import { rotaAdmin } from '../../../../../servidor/rotas/rota';

/** Convidar administrador (ADMAUTH-17, ADMAUTH-50). */
export const POST = rotaAdmin({
  entrada: ConvidarAdminReq,
  saida: ConviteCriadoRes,
  executar: ({ sessao, entrada, ip }) =>
    convidarAdmin({ atorId: sessao.usuarioId, email: entrada.email, ip }, lerAmbiente(AmbienteWeb, process.env)),
});
