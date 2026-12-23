import { obterPrisma, semear } from '@kofi/db';
import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import { authDeTeste, pedido } from '../../teste/auth';
import { criarAdminTeste } from '../../teste/fabricas';
import { usarAmbienteWebDeTeste } from '../../teste/sessao';
import { responderAuth } from './responder-auth';

beforeAll(async () => {
  await semear(obterPrisma());
});

afterEach(() => {
  vi.unstubAllEnvs();
});

it('BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web', async () => {
  usarAmbienteWebDeTeste();
  await criarAdminTeste({ email: 'admin30@kofi.test', senha: 'senha-forte-do-admin-123' });
  // As erradas usam um e-mail sem conta: o limite é por IP, e a 5ª senha errada de um admin já o bloquearia (ADMAUTH-04).
  const tentativa = () => pedido('/sign-in/email', { corpo: { email: 'sem-conta30@kofi.test', password: 'senha-errada-000' }, ip: '203.0.113.30' });
  const outraInstancia = authDeTeste();

  const status: number[] = [];
  for (let vez = 0; vez < 10; vez += 1) {
    const resposta = vez % 2 === 0 ? await outraInstancia.handler(tentativa()) : await responderAuth(tentativa());
    status.push(resposta.status);
  }
  expect(status).toEqual(Array.from({ length: 10 }, () => 401));

  const decimaPrimeira = await responderAuth(tentativa());
  expect(decimaPrimeira.status).toBe(429);
  expect(await decimaPrimeira.json()).toEqual({
    erro: { codigo: 'limite_excedido', mensagem: 'Muitas tentativas. Aguarde um instante e tente novamente.' },
  });
  expect(Number(decimaPrimeira.headers.get('retry-after'))).toBeGreaterThan(0);

  // Outro IP continua entrando.
  const outroIp = await responderAuth(
    pedido('/sign-in/email', { corpo: { email: 'admin30@kofi.test', password: 'senha-forte-do-admin-123' }, ip: '203.0.113.31' }),
  );
  expect(outroIp.status).toBe(200);
});
