import type { AmbienteWeb } from '@kofi/contracts';
import { buscarUsuarioParaLogin, registrarSenhaRedefinida } from '@kofi/db';
import { obterClienteEmail } from '@kofi/integracoes';
import { emailRedefinicao } from '../emails/redefinicao';
import { ipDaRequisicao } from '../ip';
import { logger } from '../log';

type AmbienteEmail = Pick<AmbienteWeb, 'RESEND_API_KEY' | 'EMAIL_REMETENTE'>;

/**
 * `sendResetPassword` do Better Auth. Envia o link só a admin ativo (ADMAUTH-25, ADMAUTH-26). A resposta da
 * rota é sempre a mesma (ADMAUTH-24): nada aqui lança, e a falha de envio já foi ao Sentry pelo cliente.
 */
export async function enviarLinkRedefinicao({ user, url }: { user: { email: string }; url: string }, ambiente: AmbienteEmail): Promise<void> {
  const usuario = await buscarUsuarioParaLogin(user.email.toLowerCase());
  if (!usuario || usuario.papel !== 'admin' || !usuario.ativo) return;
  const cliente = obterClienteEmail({ apiKey: ambiente.RESEND_API_KEY, remetente: ambiente.EMAIL_REMETENTE });
  if (!cliente) {
    // Sem o e-mail nem o link (ADMAUTH-54).
    logger.warn('envio de e-mail não configurado');
    return;
  }
  try {
    await cliente.enviar({ para: user.email, ...emailRedefinicao({ link: url }), chaveIdempotencia: `redefinicao-${crypto.randomUUID()}` });
  } catch {
    // O cliente já mandou a falha ao Sentry, sem o corpo (ADMAUTH-41).
  }
}

/** `onPasswordReset` do Better Auth: zera falhas e bloqueio e audita, com o IP da requisição (ADMAUTH-27, ADMAUTH-47). */
export async function aoRedefinirSenha({ user }: { user: { id: string; email: string } }, requisicao?: Request): Promise<void> {
  await registrarSenhaRedefinida({
    usuarioId: user.id,
    email: user.email,
    ip: requisicao ? ipDaRequisicao(requisicao.headers) : null,
  });
}
