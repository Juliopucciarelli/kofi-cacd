import { obterPrisma } from '@kofi/db';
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

/**
 * Cria um usuário com o papel pedido e devolve o cookie de uma sessão dele. O login por senha só
 * aceita admin (ADMAUTH-03); o aluno entra pelo Google, então a sessão dele nasce como admin e o
 * papel vira aluno logo depois. A sessão é lida do banco a cada requisição, então vale o papel novo.
 */
export async function entrarComo(papel: 'aluno' | 'admin', email: string): Promise<{ cookie: string; usuarioId: string }> {
  const senha = 'senha-forte-de-teste-123';
  const { usuarioId } = await criarUsuarioTeste({ email, senha, papel: 'admin' });
  const login = await obterAuth().handler(pedido('/sign-in/email', { corpo: { email, password: senha } }));
  if (login.status !== 200) throw new Error(`login de teste falhou com ${login.status}`);
  if (papel === 'aluno') await obterPrisma().usuarios.update({ where: { id: usuarioId }, data: { papel: 'aluno' } });
  return { cookie: cookiesDe(login), usuarioId };
}
