import { comLockDosAdmins, reativarAdminNaTx, registrarAuditoria } from '@kofi/db';
import { buscarAlvo } from './desativar-admin';

/** Reativa um admin desativado, com as falhas e o bloqueio zerados, e grava a auditoria (ADMAUTH-32, ADMAUTH-47). */
export function reativarAdmin(pedido: { atorId: string; alvoId: string; ip: string | null }): Promise<{ id: string; ativo: boolean }> {
  return comLockDosAdmins(async (tx) => {
    const alvo = await buscarAlvo(tx, pedido.alvoId);
    if (alvo.ativo) return { id: pedido.alvoId, ativo: true };
    await reativarAdminNaTx(tx, pedido.alvoId);
    await registrarAuditoria(tx, {
      atorId: pedido.atorId,
      acao: 'admin.reativado',
      entidade: 'usuarios',
      entidadeId: pedido.alvoId,
      antes: { email: alvo.email, ativo: false },
      depois: { email: alvo.email, ativo: true },
      ip: pedido.ip,
    });
    return { id: pedido.alvoId, ativo: true };
  });
}
