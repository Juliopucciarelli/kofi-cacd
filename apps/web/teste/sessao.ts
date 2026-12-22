import { vi } from 'vitest';
import { obterAuth } from '../servidor/auth/auth';
import { ambienteWebDeTeste } from './ambiente-de-teste';
import { cookiesDe, pedido } from './auth';
import { criarUsuarioTeste } from './fabricas';

/** Põe o ambiente falso em process.env, com a DATABASE_URL da kofi_test, para obterAuth. */
export function usarAmbienteWebDeTeste(): void {
  for (const [nome, valor] of Object.entries({ ...ambienteWebDeTeste, DATABASE_URL: process.env.DATABASE_URL ?? '' })) {
    vi.stubEnv(nome, valor);
  }
}

/** Cria um usuário com o papel pedido, entra com e-mail e senha e devolve o cookie da sessão. */
export async function entrarComo(papel: 'aluno' | 'admin', email: string): Promise<{ cookie: string; usuarioId: string }> {
  const senha = 'senha-forte-de-teste-123';
  const { usuarioId } = await criarUsuarioTeste({ email, senha, papel });
  const login = await obterAuth().handler(pedido('/sign-in/email', { corpo: { email, password: senha } }));
  if (login.status !== 200) throw new Error(`login de teste falhou com ${login.status}`);
  return { cookie: cookiesDe(login), usuarioId };
}
