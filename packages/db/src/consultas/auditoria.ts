import type { AcaoAuditoria } from '@kofi/core';
import type { Prisma } from '../gerado/prisma/client.js';
import { obterPrisma } from '../cliente.js';

/** Quem fez a ação pela tela, e de que IP, para a auditoria (ADMAUTH-47). */
export type AtorAuditoria = { id: string; ip: string | null };

export interface RegistroAuditoria {
  /** Admin que fez a ação; nulo quando foi o sistema (ADMAUTH-43). */
  atorId: string | null;
  acao: AcaoAuditoria;
  entidade: 'usuarios' | 'convites_admin' | 'importacoes' | 'questoes' | 'conteudos' | 'planos_precos' | 'concursos' | 'assuntos';
  entidadeId: string;
  antes: Prisma.InputJsonObject | null;
  depois: Prisma.InputJsonObject | null;
  ip: string | null;
}

export interface LinhaAuditoria {
  id: string;
  criadoEm: Date;
  /** Nulo quando foi o sistema. */
  ator: { nome: string; email: string } | null;
  acao: string;
  entidade: string;
  antes: Prisma.JsonValue | null;
  depois: Prisma.JsonValue | null;
}

/** Uma página da auditoria, a linha mais nova primeiro, e o total de linhas (ADMAUTH-43). */
export async function listarAuditoria(dados: { pagina: number; porPagina: number }): Promise<{ linhas: LinhaAuditoria[]; total: number }> {
  const prisma = obterPrisma();
  const [linhas, total] = await Promise.all([
    prisma.auditoria.findMany({
      orderBy: [{ created_at: 'desc' }, { id: 'desc' }],
      skip: (dados.pagina - 1) * dados.porPagina,
      take: dados.porPagina,
      select: {
        id: true,
        created_at: true,
        acao: true,
        entidade: true,
        antes_json: true,
        depois_json: true,
        usuarios: { select: { nome: true, email: true } },
      },
    }),
    prisma.auditoria.count(),
  ]);
  return {
    linhas: linhas.map((linha) => ({
      id: linha.id,
      criadoEm: linha.created_at,
      ator: linha.usuarios,
      acao: linha.acao,
      entidade: linha.entidade,
      antes: linha.antes_json,
      depois: linha.depois_json,
    })),
    total,
  };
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
