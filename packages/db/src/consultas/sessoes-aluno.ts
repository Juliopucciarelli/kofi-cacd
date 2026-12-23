import { obterPrisma } from '../cliente.js';

/** `ativo` do usuário; null quando ele não existe (AUTH-08). */
export async function buscarAtivoDoUsuario(usuarioId: string): Promise<boolean | null> {
  const usuario = await obterPrisma().usuarios.findUnique({ where: { id: usuarioId }, select: { ativo: true } });
  return usuario?.ativo ?? null;
}

/** Se o e-mail já é de outro usuário, que não `usuarioId` (AUTH-07, no login seguinte). O e-mail chega em minúsculas. */
export async function emailDeOutroUsuario(email: string, usuarioId: string): Promise<boolean> {
  const outros = await obterPrisma().usuarios.count({ where: { email, NOT: { id: usuarioId } } });
  return outros > 0;
}
