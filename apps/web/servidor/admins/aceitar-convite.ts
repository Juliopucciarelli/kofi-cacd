import { ErroDominio } from '@kofi/core';
import { hashTokenConvite } from '@kofi/core/cripto';
import { aceitarConviteSePendente, buscarConvitePendente, comLockDosAdmins, criarAdmin, existeUsuarioComEmail, registrarAuditoria } from '@kofi/db';
import { hashSenha } from '../auth/senha';

/** O e-mail do convite, ou null quando o link não vale mais (ADMAUTH-18, ADMAUTH-19). */
export function buscarConviteValido(token: string, agora = new Date()): Promise<{ email: string } | null> {
  return buscarConvitePendente(hashTokenConvite(token), agora);
}

/**
 * Aceita o convite numa transação: consome o convite com um UPDATE condicional, cria o admin com a senha
 * em Argon2id e grava a auditoria. Qualquer recusa desfaz tudo e o convite continua valendo
 * (ADMAUTH-20, ADMAUTH-48). A sessão é criada pelo cliente, com o login normal (design.md, Tech Decisions).
 */
export async function aceitarConvite(
  pedido: { token: string; nome: string; senha: string; ip: string | null },
  agora = new Date(),
): Promise<{ email: string }> {
  // O hash sai antes da transação para ela segurar o lock o mínimo possível.
  const senhaEmHash = await hashSenha(pedido.senha);
  return comLockDosAdmins(async (tx) => {
    const email = await aceitarConviteSePendente(tx, hashTokenConvite(pedido.token), agora);
    if (!email) throw new ErroDominio('convite_invalido');
    if (await existeUsuarioComEmail(email, tx)) throw new ErroDominio('email_ja_cadastrado');
    const usuarioId = await criarAdmin(tx, { email, nome: pedido.nome, hashSenha: senhaEmHash });
    await registrarAuditoria(tx, {
      atorId: usuarioId,
      acao: 'admin.convite_aceito',
      entidade: 'usuarios',
      entidadeId: usuarioId,
      antes: null,
      depois: { email, nome: pedido.nome, ativo: true },
      ip: pedido.ip,
    });
    return { email };
  });
}
