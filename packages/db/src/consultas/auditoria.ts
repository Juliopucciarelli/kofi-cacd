import type { AcaoAuditoria } from '@kofi/core';
import type { Prisma } from '../gerado/prisma/client.js';

export interface RegistroAuditoria {
  /** Admin que fez a ação; nulo quando foi o sistema (ADMAUTH-43). */
  atorId: string | null;
  acao: AcaoAuditoria;
  entidade: 'usuarios' | 'convites_admin';
  entidadeId: string;
  antes: Prisma.InputJsonObject | null;
  depois: Prisma.InputJsonObject | null;
  ip: string | null;
}

/** Uma linha em `auditoria`, na mesma transação da ação que ela registra (ADMAUTH-47). */
export async function registrarAuditoria(tx: Prisma.TransactionClient, registro: RegistroAuditoria): Promise<void> {
  await tx.auditoria.create({
    data: {
      ator_id: registro.atorId,
      acao: registro.acao,
      entidade: registro.entidade,
      entidade_id: registro.entidadeId,
      antes_json: registro.antes ?? undefined,
      depois_json: registro.depois ?? undefined,
      ip_address: registro.ip,
    },
  });
}
