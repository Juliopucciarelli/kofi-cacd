import { obterPrisma } from '@kofi/db';
import { afterEach, expect, it, vi } from 'vitest';
import { pedido } from '../../../../teste/auth';
import { usarAmbienteWebDeTeste } from '../../../../teste/sessao';

afterEach(() => {
  vi.unstubAllEnvs();
});

it('BASE-25 a rota /api/auth/sign-up/email do app recusa com 400 e não cria usuário', async () => {
  usarAmbienteWebDeTeste();
  const { POST } = await import('./route');
  const resposta = await POST(pedido('/sign-up/email', { corpo: { email: 'rota25@kofi.test', password: 'senha-forte-123', name: 'Rota' } }));
  expect(resposta.status).toBe(400);
  expect(await obterPrisma().usuarios.count({ where: { email: 'rota25@kofi.test' } })).toBe(0);
});
