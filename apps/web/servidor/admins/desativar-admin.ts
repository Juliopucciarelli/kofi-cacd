import { ErroDominio } from '@kofi/core';
import {
  buscarAdmin,
  comLockDosAdmins,
  contarAdminsAtivosExceto,
  desativarAdminNaTx,
  registrarAuditoria,
  type TransacaoAdmins,
} from '@kofi/db';
import { z } from 'zod';

const IdUsuario = z.uuid();

/** O admin alvo, sob o lock dos admins; id que não é uuid ou não é de admin dá `nao_encontrado`. */
export async function buscarAlvo(tx: TransacaoAdmins, alvoId: string): Promise<{ email: string; ativo: boolean }> {
  const alvo = IdUsuario.safeParse(alvoId).success ? await buscarAdmin(tx, alvoId) : null;
  if (!alvo) throw new ErroDominio('nao_encontrado');
  return alvo;
}

/**
 * Desativa um admin. O lock dos admins põe desativações simultâneas em série: a segunda conta os ativos
 * já sem a primeira e recebe `ultimo_admin_ativo` (ADMAUTH-33, ADMAUTH-34, N3). Apaga as sessões do alvo,
 * inclusive a de quem desativou a própria conta (ADMAUTH-31, ADMAUTH-51), e grava a auditoria (ADMAUTH-47).
 */
export function desativarAdmin(pedido: { atorId: string; alvoId: string; ip: string | null }): Promise<{ id: string; ativo: boolean }> {
  return comLockDosAdmins(async (tx) => {
    const alvo = await buscarAlvo(tx, pedido.alvoId);
    if (!alvo.ativo) return { id: pedido.alvoId, ativo: false };
    if ((await contarAdminsAtivosExceto(tx, pedido.alvoId)) === 0) throw new ErroDominio('ultimo_admin_ativo');
    await desativarAdminNaTx(tx, pedido.alvoId);
    await registrarAuditoria(tx, {
      atorId: pedido.atorId,
      acao: 'admin.desativado',
      entidade: 'usuarios',
      entidadeId: pedido.alvoId,
      antes: { email: alvo.email, ativo: true },
      depois: { email: alvo.email, ativo: false },
      ip: pedido.ip,
    });
    return { id: pedido.alvoId, ativo: false };
  });
}
