import { createHash, randomBytes } from 'node:crypto';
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

/** Convite gravado direto no banco, com o SHA-256 do token; devolve o token do link. Por padrão vale 48 h. */
export async function criarConviteTeste(dados: {
  email: string;
  expiraEm?: Date;
  aceitoEm?: Date | null;
}): Promise<{ token: string; conviteId: string }> {
  const token = randomBytes(32).toString('base64url');
  const convite = await obterPrisma().convites_admin.create({
    data: {
      email: dados.email,
      token_hash: createHash('sha256').update(token).digest('hex'),
      expira_em: dados.expiraEm ?? new Date(Date.now() + 48 * 60 * 60 * 1000),
      aceito_em: dados.aceitoEm ?? null,
    },
  });
  return { token, conviteId: convite.id };
}

/** Admin com senha, como a 015 cria (BASE-18). */
export function criarAdminTeste({ email, senha }: Omit<UsuarioTeste, 'papel'>): Promise<{ usuarioId: string }> {
  return criarUsuarioTeste({ email, senha, papel: 'admin' });
}
