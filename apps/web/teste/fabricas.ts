import { obterPrisma } from '@kofi/db';
import { hashSenha } from '../servidor/auth/senha';

/** Cria um admin com senha: usuarios (papel admin) e contas (provider 'credential') (BASE-18). */
export async function criarAdminTeste({ email, senha }: { email: string; senha: string }): Promise<{ usuarioId: string }> {
  const prisma = obterPrisma();
  const usuario = await prisma.usuarios.create({ data: { email, nome: 'Admin de Teste', papel: 'admin', email_verificado: true } });
  await prisma.contas.create({
    data: { usuario_id: usuario.id, provider_id: 'credential', account_id: usuario.id, password: await hashSenha(senha) },
  });
  return { usuarioId: usuario.id };
}
