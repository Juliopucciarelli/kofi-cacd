import { obterPrisma } from '@kofi/db';
import { hashSenha } from '../servidor/auth/senha';

interface UsuarioTeste {
  email: string;
  senha: string;
  papel?: 'aluno' | 'admin';
}

/** Cria um usuário com senha: usuarios e contas (provider 'credential', senha em Argon2id). */
export async function criarUsuarioTeste({ email, senha, papel = 'aluno' }: UsuarioTeste): Promise<{ usuarioId: string }> {
  const prisma = obterPrisma();
  const usuario = await prisma.usuarios.create({ data: { email, nome: 'Usuário de Teste', papel, email_verificado: true } });
  await prisma.contas.create({
    data: { usuario_id: usuario.id, provider_id: 'credential', account_id: usuario.id, password: await hashSenha(senha) },
  });
  return { usuarioId: usuario.id };
}

/** Admin com senha, como a 015 cria (BASE-18). */
export function criarAdminTeste({ email, senha }: Omit<UsuarioTeste, 'papel'>): Promise<{ usuarioId: string }> {
  return criarUsuarioTeste({ email, senha, papel: 'admin' });
}
