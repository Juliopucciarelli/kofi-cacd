import { obterPrisma, semear } from '@kofi/db';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { obterAuth } from '../servidor/auth/auth';
import { pedido } from '../teste/auth';
import { entrarComo, usarAmbienteWebDeTeste } from '../teste/sessao';
import { sair } from './sessao';

/** O navegador da aluna: leva o cookie dela nos pedidos de mesma origem ao handler do Better Auth. */
function navegadorCom(cookie: string) {
  const chamadas: string[] = [];
  vi.stubGlobal('fetch', async (caminho: string, init: RequestInit) => {
    chamadas.push(`${init.method} ${caminho}`);
    expect(init.credentials).toBe('same-origin');
    const corpo: unknown = init.body ? JSON.parse(String(init.body)) : undefined;
    return obterAuth().handler(pedido(caminho.replace('/api/auth', ''), { metodo: init.method, corpo, cookie }));
  });
  return chamadas;
}

// Os limites de login vêm de configuracoes.
beforeAll(async () => {
  await semear(obterPrisma());
});

beforeEach(() => {
  usarAmbienteWebDeTeste();
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('sair', () => {
  it('CASCA-11 "Sair" chama POST /api/auth/sign-out, volta para / e o cookie antigo recebe 401 em list-sessions', async () => {
    const { cookie } = await entrarComo('aluno', 'casca11@kofi.test');
    const antes = await obterAuth().handler(pedido('/list-sessions', { cookie }));
    expect(antes.status).toBe(200);

    const chamadas = navegadorCom(cookie);
    const navegar = vi.fn();
    await sair(navegar);

    expect(chamadas).toEqual(['POST /api/auth/sign-out']);
    expect(navegar.mock.calls).toEqual([['/']]);
    const depois = await obterAuth().handler(pedido('/list-sessions', { cookie }));
    expect(depois.status).toBe(401);
  });
});
