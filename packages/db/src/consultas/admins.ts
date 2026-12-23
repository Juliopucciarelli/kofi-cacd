import type { Prisma } from '../gerado/prisma/client.js';
import { obterPrisma } from '../cliente.js';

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

export async function existeUsuarioComEmail(tx: TransacaoAdmins, email: string): Promise<boolean> {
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
