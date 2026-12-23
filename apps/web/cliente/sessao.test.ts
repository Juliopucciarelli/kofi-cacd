import { afterEach, describe, expect, it, vi } from 'vitest';
import { ErroApi } from './api-cliente';
import { entrarComGoogle, sair } from './sessao';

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

describe('sair do aluno', () => {
  it('AUTH-17 Sair pede o sign-out e, com ele aceito, abre /', async () => {
    const pedidos: string[] = [];
    vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
      pedidos.push(`${init.method} ${url}`);
      return Response.json({ success: true });
    });
    const navegar = vi.fn();

    await sair(navegar);

    expect(pedidos).toEqual(['POST /api/auth/sign-out']);
    expect(navegar.mock.calls).toEqual([['/']]);
  });
});

describe('entrarComGoogle', () => {
  it('AUTH-02 pede o login social do Google com volta em /inicio e erro em /, e navega para a URL do Google', async () => {
    const urlGoogle = 'https://accounts.google.com/o/oauth2/v2/auth?state=abc';
    const chamadas: { url: string; init: RequestInit }[] = [];
    vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
      chamadas.push({ url, init });
      return Response.json({ url: urlGoogle, redirect: true });
    });
    const navegar = vi.fn();

    await entrarComGoogle(navegar);

    expect(chamadas).toHaveLength(1);
    expect(chamadas[0]?.url).toBe('/api/auth/sign-in/social');
    expect(chamadas[0]?.init.method).toBe('POST');
    expect(JSON.parse(String(chamadas[0]?.init.body))).toEqual({ provider: 'google', callbackURL: '/inicio', errorCallbackURL: '/' });
    expect(navegar).toHaveBeenCalledWith(urlGoogle);
  });
});
