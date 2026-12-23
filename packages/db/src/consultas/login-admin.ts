import { BLOQUEIO_ADMIN_SEG, INATIVIDADE_ADMIN_SEG, TENTATIVAS_ANTES_DO_BLOQUEIO } from '@kofi/core';
import { obterPrisma } from '../cliente.js';
import { registrarAuditoria } from './auditoria.js';

export interface UsuarioParaLogin {
  id: string;
  papel: 'aluno' | 'admin';
  ativo: boolean;
  bloqueadoAte: Date | null;
  /** Hash Argon2id da conta de senha; nulo para quem só entra pelo Google. */
  hashSenha: string | null;
}

/** O que o login do Admin confere antes da senha. O e-mail chega já em minúsculas. */
export async function buscarUsuarioParaLogin(email: string): Promise<UsuarioParaLogin | null> {
  const usuario = await obterPrisma().usuarios.findUnique({
    where: { email },
    select: {
      id: true,
      papel: true,
      ativo: true,
      bloqueado_ate: true,
      contas: { where: { provider_id: 'credential' }, select: { password: true } },
    },
  });
  if (!usuario) return null;
  return {
    id: usuario.id,
    papel: usuario.papel,
    ativo: usuario.ativo,
    bloqueadoAte: usuario.bloqueado_ate,
    hashSenha: usuario.contas[0]?.password ?? null,
  };
}

/**
 * Conta uma senha errada num só comando, seguro com logins em paralelo. A 5ª seguida bloqueia por
 * 15 minutos e zera o contador; depois que o bloqueio vence, a falha seguinte é a 1ª de uma nova série
 * (ADMAUTH-04, ADMAUTH-07). Uma falha que chega com o bloqueio já valendo (um pedido em paralelo
 * bloqueou depois da conferência de antes) não soma nem estende o bloqueio, e responde bloqueado (ADMAUTH-05).
 */
export async function registrarFalhaLogin(usuarioId: string, agora: Date): Promise<{ bloqueado: boolean }> {
  const [linha] = await obterPrisma().$queryRaw<{ bloqueado: boolean }[]>`
    WITH n AS (
      SELECT id,
             (bloqueado_ate IS NOT NULL AND bloqueado_ate > ${agora}::timestamptz) AS ja_bloqueado,
             CASE WHEN bloqueado_ate IS NOT NULL AND bloqueado_ate <= ${agora}::timestamptz THEN 1
                  ELSE tentativas_falhas + 1 END AS novo
      FROM usuarios WHERE id = ${usuarioId}::uuid FOR UPDATE)
    UPDATE usuarios u SET
      tentativas_falhas = CASE WHEN n.ja_bloqueado THEN u.tentativas_falhas
                               WHEN n.novo >= ${TENTATIVAS_ANTES_DO_BLOQUEIO} THEN 0 ELSE n.novo END,
      bloqueado_ate = CASE WHEN n.ja_bloqueado THEN u.bloqueado_ate
                           WHEN n.novo >= ${TENTATIVAS_ANTES_DO_BLOQUEIO} THEN ${agora}::timestamptz + make_interval(secs => ${BLOQUEIO_ADMIN_SEG})
                           WHEN u.bloqueado_ate <= ${agora}::timestamptz THEN NULL
                           ELSE u.bloqueado_ate END
    FROM n WHERE u.id = n.id
    RETURNING (n.ja_bloqueado OR n.novo >= ${TENTATIVAS_ANTES_DO_BLOQUEIO}) AS bloqueado`;
  return { bloqueado: linha?.bloqueado ?? false };
}

/**
 * Login aceito: zera as falhas e grava o último acesso (ADMAUTH-06), só se o admin ainda está ativo e
 * sem bloqueio. Falso quando um pedido em paralelo bloqueou ou alguém desativou a conta (N1).
 */
export async function registrarLoginOk(usuarioId: string, agora: Date): Promise<boolean> {
  const { count } = await obterPrisma().usuarios.updateMany({
    where: { id: usuarioId, ativo: true, OR: [{ bloqueado_ate: null }, { bloqueado_ate: { lte: agora } }] },
    data: { tentativas_falhas: 0, bloqueado_ate: null, ultimo_login_em: agora },
  });
  return count === 1;
}

/**
 * Depois da troca de senha pelo link: zera a série de falhas e o bloqueio e grava a auditoria, na mesma
 * transação (ADMAUTH-27, ADMAUTH-47). As sessões já foram apagadas pelo Better Auth.
 */
export async function registrarSenhaRedefinida(dados: { usuarioId: string; email: string; ip: string | null }): Promise<void> {
  await obterPrisma().$transaction(async (tx) => {
    await tx.usuarios.update({ where: { id: dados.usuarioId }, data: { tentativas_falhas: 0, bloqueado_ate: null } });
    await registrarAuditoria(tx, {
      atorId: dados.usuarioId,
      acao: 'admin.senha_redefinida',
      entidade: 'usuarios',
      entidadeId: dados.usuarioId,
      antes: null,
      depois: { email: dados.email },
      ip: dados.ip,
    });
  });
}

export async function apagarSessao(sessaoId: string): Promise<void> {
  await obterPrisma().sessoes.deleteMany({ where: { id: sessaoId } });
}

/**
 * Atividade da sessão de admin, gravada em toda requisição: parada há 8 h ou mais, ela é apagada;
 * senão, `updated_at` vira agora (ADMAUTH-09, ADMAUTH-10). Sessão de aluno não muda.
 */
export async function registrarAtividadeAdmin(token: string, agora: Date): Promise<'ativa' | 'expirada' | 'nao_admin'> {
  const prisma = obterPrisma();
  const expiradas = await prisma.$queryRaw<{ id: string }[]>`
    DELETE FROM sessoes s USING usuarios u
    WHERE s.token = ${token} AND u.id = s.usuario_id AND u.papel = 'admin'
      AND s.updated_at <= ${agora}::timestamptz - make_interval(secs => ${INATIVIDADE_ADMIN_SEG})
    RETURNING s.id::text AS id`;
  if (expiradas.length > 0) return 'expirada';
  // O trigger set_updated_at_sessoes também põe NOW(): o mesmo instante, a menos do relógio do banco.
  const ativas = await prisma.$queryRaw<{ id: string }[]>`
    UPDATE sessoes s SET updated_at = ${agora}::timestamptz FROM usuarios u
    WHERE s.token = ${token} AND u.id = s.usuario_id AND u.papel = 'admin'
    RETURNING s.id::text AS id`;
  return ativas.length > 0 ? 'ativa' : 'nao_admin';
}
