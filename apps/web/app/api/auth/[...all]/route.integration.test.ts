import { obterPrisma } from '@kofi/db';
import { afterEach, expect, it, vi } from 'vitest';
import { ambienteWebDeTeste } from '../../../../teste/ambiente-de-teste';
import { pedido } from '../../../../teste/auth';

afterEach(() => {
  vi.unstubAllEnvs();
});

it('BASE-25 a rota /api/auth/sign-up/email do app recusa com 400 e não cria usuário', async () => {
  for (const [nome, valor] of Object.entries({ ...ambienteWebDeTeste, DATABASE_URL: process.env.DATABASE_URL ?? '' })) {
    vi.stubEnv(nome, valor);
  }
  const { POST } = await import('./route');
  const resposta = await POST(pedido('/sign-up/email', { corpo: { email: 'rota25@kofi.test', password: 'senha-forte-123', name: 'Rota' } }));
  expect(resposta.status).toBe(400);
  expect(await obterPrisma().usuarios.count({ where: { email: 'rota25@kofi.test' } })).toBe(0);
});
