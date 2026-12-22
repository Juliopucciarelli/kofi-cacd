import { afterEach, describe, expect, it, vi } from 'vitest';
import { ErroApi } from './api-cliente';
import { sair } from './sessao';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('sair', () => {
  it('CASCA-11 se o sign-out falha, sair() lança ErroApi e não volta para /', async () => {
    vi.stubGlobal('fetch', async () => {
      throw new TypeError('Failed to fetch');
    });
    const navegar = vi.fn();
    const erro = await sair(navegar).catch((motivo: unknown) => motivo);
    expect(erro).toBeInstanceOf(ErroApi);
    expect((erro as ErroApi).codigo).toBe('falha_rede');
    expect(navegar).not.toHaveBeenCalled();
  });
});
