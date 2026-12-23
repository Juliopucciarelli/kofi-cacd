import { obterPrisma } from '../cliente.js';

/** `ativo` do usuário; null quando ele não existe (AUTH-08). */
export async function buscarAtivoDoUsuario(usuarioId: string): Promise<boolean | null> {
  const usuario = await obterPrisma().usuarios.findUnique({ where: { id: usuarioId }, select: { ativo: true } });
  return usuario?.ativo ?? null;
}

/**
 * Limite de sessões do aluno (AUTH-14 a AUTH-16): marca `revogada_por_limite` nas sessões válidas do
 * aluno além das `maximo` mais recentes. Cada login roda isto depois de gravar a própria sessão: o
 * último a rodar vê todas, e uma visão parcial nunca marca uma das mais recentes (AUTH-15). O
 * `FOR UPDATE` na linha do usuário põe os logins simultâneos em fila. Admin: nada a fazer. Devolve
 * quantas marcou.
 */
export async function aplicarLimiteSessoesAluno(usuarioId: string, agora: Date, maximo: number): Promise<number> {
  const prisma = obterPrisma();
  return prisma.$transaction(async (tx) => {
    const aluno = await tx.$queryRaw<{ id: string }[]>`
      SELECT id::text AS id FROM usuarios WHERE id = ${usuarioId}::uuid AND papel = 'aluno' FOR UPDATE`;
    if (aluno.length === 0) return 0;
    return tx.$executeRaw`
      UPDATE sessoes SET revogada_por_limite = true
      WHERE id IN (
        SELECT id FROM sessoes
        WHERE usuario_id = ${usuarioId}::uuid AND NOT revogada_por_limite AND expires_at > ${agora}::timestamptz
        ORDER BY created_at DESC, id DESC
        OFFSET ${maximo}::int)`;
  });
}

/** Se a sessão deste token foi encerrada pelo limite de sessões (AUTH-14). */
export async function sessaoRevogadaPorLimite(token: string): Promise<boolean> {
  const sessao = await obterPrisma().sessoes.findUnique({ where: { token }, select: { revogada_por_limite: true } });
  return sessao?.revogada_por_limite === true;
}

/** Se o e-mail já é de outro usuário, que não `usuarioId` (AUTH-07, no login seguinte). O e-mail chega em minúsculas. */
export async function emailDeOutroUsuario(email: string, usuarioId: string): Promise<boolean> {
  const outros = await obterPrisma().usuarios.count({ where: { email, NOT: { id: usuarioId } } });
  return outros > 0;
}
