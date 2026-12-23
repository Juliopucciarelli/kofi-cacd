import { obterPrisma } from '../cliente.js';

export interface UsuarioParaLogin {
  id: string;
  papel: 'aluno' | 'admin';
  ativo: boolean;
  bloqueadoAte: Date | null;
}

/** O que o login do Admin confere antes da senha. O e-mail chega já em minúsculas. */
export async function buscarUsuarioParaLogin(email: string): Promise<UsuarioParaLogin | null> {
  const usuario = await obterPrisma().usuarios.findUnique({
    where: { email },
    select: { id: true, papel: true, ativo: true, bloqueado_ate: true },
  });
  return usuario && { id: usuario.id, papel: usuario.papel, ativo: usuario.ativo, bloqueadoAte: usuario.bloqueado_ate };
}

/** Login aceito: zera as falhas e grava o último acesso (ADMAUTH-06). */
export async function registrarLoginOk(usuarioId: string, agora: Date): Promise<void> {
  await obterPrisma().usuarios.update({
    where: { id: usuarioId },
    data: { tentativas_falhas: 0, bloqueado_ate: null, ultimo_login_em: agora },
  });
}
