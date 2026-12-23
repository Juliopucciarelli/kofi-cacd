import { CONVITE_ADMIN_VALIDADE_SEG, ErroDominio } from '@kofi/core';
import { gerarTokenConvite } from '@kofi/core/cripto';
import type { AmbienteWeb } from '@kofi/contracts';
import { apagarConvite, confirmarConviteEnviado, existeUsuarioComEmail, inserirConvite } from '@kofi/db';
import { obterClienteEmail } from '@kofi/integracoes';
import { emailConvite } from '../emails/convite';

type AmbienteConvite = Pick<AmbienteWeb, 'BETTER_AUTH_URL' | 'RESEND_API_KEY' | 'EMAIL_REMETENTE'>;

/**
 * Convida um admin (design.md, Serviços de admins). Ordem: envio configurado, e-mail livre, grava o
 * convite, envia; se o envio falha, apaga o convite; se dá certo, invalida os anteriores e audita.
 * O e-mail chega normalizado pelo contrato `ConvidarAdminReq`.
 */
export async function convidarAdmin(
  pedido: { atorId: string; email: string; ip: string | null },
  ambiente: AmbienteConvite,
  agora = new Date(),
): Promise<{ email: string }> {
  const cliente = obterClienteEmail({ apiKey: ambiente.RESEND_API_KEY, remetente: ambiente.EMAIL_REMETENTE });
  if (!cliente) throw new ErroDominio('email_nao_configurado');
  if (await existeUsuarioComEmail(pedido.email)) throw new ErroDominio('email_ja_cadastrado');

  const { token, hash } = gerarTokenConvite();
  const convite = await inserirConvite({
    email: pedido.email,
    tokenHash: hash,
    expiraEm: new Date(agora.getTime() + CONVITE_ADMIN_VALIDADE_SEG * 1000),
    criadoPor: pedido.atorId,
  });

  const link = new URL(`/admin/convite/${token}`, ambiente.BETTER_AUTH_URL).toString();
  try {
    await cliente.enviar({ para: convite.email, ...emailConvite({ link, expiraEm: convite.expiraEm }), chaveIdempotencia: `convite-${convite.id}` });
  } catch {
    // O cliente já mandou a falha ao Sentry, sem o corpo (ADMAUTH-41).
    await apagarConvite(convite.id);
    throw new ErroDominio('falha_envio_email');
  }

  await confirmarConviteEnviado({ convite, atorId: pedido.atorId, ip: pedido.ip, agora });
  return { email: convite.email };
}
