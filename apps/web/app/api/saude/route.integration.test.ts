import { afterEach, expect, it, vi } from 'vitest';

afterEach(async () => {
  const { encerrarPrisma } = await import('@kofi/db');
  await encerrarPrisma();
  vi.unstubAllEnvs();
  vi.resetModules();
});

it('BASE-51 responde 200 com status ok quando o banco responde, sem sessão', async () => {
  const { GET } = await import('./route.ts');
  const resposta = await GET();
  expect(resposta.status).toBe(200);
  expect(await resposta.json()).toEqual({ status: 'ok' });
});

it('BASE-51 responde 503 com status indisponivel quando o banco não responde', async () => {
  // Porta 1: nada escuta ali, então a conexão falha.
  vi.stubEnv('DATABASE_URL', 'postgresql://ninguem:x@127.0.0.1:1/kofi_test');
  vi.resetModules();
  const { GET } = await import('./route.ts');
  const resposta = await GET();
  expect(resposta.status).toBe(503);
  expect(await resposta.json()).toEqual({ status: 'indisponivel' });
});
