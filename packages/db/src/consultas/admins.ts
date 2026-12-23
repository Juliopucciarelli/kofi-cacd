import type { Prisma } from '../gerado/prisma/client.js';
import { obterPrisma } from '../cliente.js';
import { registrarAuditoria } from './auditoria.js';

type TransacaoAdmins = Prisma.TransactionClient;

// Chave única do lock da gestão de admins: primeiro admin, desativação e reativação ficam em série.
const LOCK_ADMINS = 'kofi:admins';

/** Roda `fn` numa transação que segura o lock dos admins até o commit (ADMAUTH-38, N3). */
export function comLockDosAdmins<T>(fn: (tx: TransacaoAdmins) => Promise<T>): Promise<T> {
  return obterPrisma().$transaction(async (tx) => {
    await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${LOCK_ADMINS}, 0))::text AS lock`;
    return fn(tx);
  });
}

export async function existeAdmin(tx: TransacaoAdmins): Promise<boolean> {
  return (await tx.usuarios.count({ where: { papel: 'admin' } })) > 0;
}

/** O e-mail já é de algum usuário, aluno ou admin (ADMAUTH-22). Recebe o e-mail já normalizado. */
export async function existeUsuarioComEmail(email: string, tx: TransacaoAdmins = obterPrisma()): Promise<boolean> {
  return (await tx.usuarios.count({ where: { email } })) > 0;
}

/** Cria o admin com a conta de senha (provider 'credential', hash Argon2id já calculado). Devolve o id. */
export async function criarAdmin(tx: TransacaoAdmins, dados: { email: string; nome: string; hashSenha: string }): Promise<string> {
  const usuario = await tx.usuarios.create({
    data: { email: dados.email, nome: dados.nome, papel: 'admin', email_verificado: true },
    select: { id: true },
  });
  await tx.contas.create({ data: { usuario_id: usuario.id, provider_id: 'credential', account_id: usuario.id, password: dados.hashSenha } });
  return usuario.id;
}

export interface ConviteInserido {
  id: string;
  email: string;
  criadoEm: Date;
  expiraEm: Date;
}

/** Grava o convite com o hash do token, nunca o token (ADMAUTH-17). */
export async function inserirConvite(dados: {
  email: string;
  tokenHash: string;
  expiraEm: Date;
  criadoPor: string;
}): Promise<ConviteInserido> {
  const convite = await obterPrisma().convites_admin.create({
    data: { email: dados.email, token_hash: dados.tokenHash, expira_em: dados.expiraEm, criado_por: dados.criadoPor },
    select: { id: true, email: true, created_at: true, expira_em: true },
  });
  return { id: convite.id, email: convite.email, criadoEm: convite.created_at, expiraEm: convite.expira_em };
}

/** O e-mail de um convite ainda valendo: nem aceito, nem expirado ou substituído (ADMAUTH-18, ADMAUTH-19). */
export async function buscarConvitePendente(tokenHash: string, agora: Date): Promise<{ email: string } | null> {
  return obterPrisma().convites_admin.findFirst({
    where: { token_hash: tokenHash, aceito_em: null, expira_em: { gt: agora } },
    select: { email: true },
  });
}

/**
 * Marca o convite como aceito só se ele ainda vale. Sob concorrência, só uma transação vence o UPDATE;
 * a outra recebe null (ADMAUTH-48).
 */
export async function aceitarConviteSePendente(tx: TransacaoAdmins, tokenHash: string, agora: Date): Promise<string | null> {
  const linhas = await tx.$queryRaw<Array<{ email: string }>>`
    UPDATE convites_admin SET aceito_em = ${agora}
    WHERE token_hash = ${tokenHash} AND aceito_em IS NULL AND expira_em > ${agora}
    RETURNING email`;
  return linhas[0]?.email ?? null;
}

/** Desfaz o convite cujo e-mail não saiu (ADMAUTH-49). */
export async function apagarConvite(id: string): Promise<void> {
  await obterPrisma().convites_admin.deleteMany({ where: { id } });
}

/**
 * Depois do envio: numa transação, invalida os convites pendentes do mesmo e-mail criados antes do novo
 * (ADMAUTH-21) e grava a auditoria `admin.convite_criado` (ADMAUTH-47). Comparar por `(created_at, id)`
 * impede que dois convites simultâneos se anulem.
 */
export async function confirmarConviteEnviado(dados: {
  convite: ConviteInserido;
  atorId: string;
  ip: string | null;
  agora: Date;
}): Promise<void> {
  const { convite, agora } = dados;
  await obterPrisma().$transaction(async (tx) => {
    await tx.$executeRaw`
      UPDATE convites_admin SET expira_em = ${agora}
      WHERE email = ${convite.email} AND aceito_em IS NULL AND expira_em > ${agora}
        AND (created_at, id) < (${convite.criadoEm}, ${convite.id}::uuid)`;
    await registrarAuditoria(tx, {
      atorId: dados.atorId,
      acao: 'admin.convite_criado',
      entidade: 'convites_admin',
      entidadeId: convite.id,
      antes: null,
      depois: { email: convite.email, expira_em: convite.expiraEm.toISOString() },
      ip: dados.ip,
    });
  });
}
