import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { apiCliente, ErroApi } from './api-cliente';

const Nota = z.object({ id: z.string(), texto: z.string() });

/** Responde ao fetch com o corpo e o status dados, e guarda o pedido feito. */
function responder(corpo: string, status = 200) {
  const espiao = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(async () => new Response(corpo, { status }));
  vi.stubGlobal('fetch', espiao);
  return espiao;
}

async function erroDe(promessa: Promise<unknown>): Promise<ErroApi> {
  const erro = await promessa.then(
    () => undefined,
    (motivo: unknown) => motivo,
  );
  expect(erro).toBeInstanceOf(ErroApi);
  return erro as ErroApi;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('apiCliente', () => {
  it('CASCA-35 resposta 2xx devolve o corpo validado pelo esquema', async () => {
    responder(JSON.stringify({ id: 'n1', texto: 'Tratado de Tordesilhas', extra: 'descartado' }));
    await expect(apiCliente('/api/v1/notas/n1', { esquema: Nota, navegar: vi.fn() })).resolves.toEqual({
      id: 'n1',
      texto: 'Tratado de Tordesilhas',
    });
  });

  it('CASCA-36 resposta de erro do Kofi lança ErroApi com o código e o status', async () => {
    responder(JSON.stringify({ erro: { codigo: 'sem_permissao', mensagem: 'Você não tem acesso a esta área.' } }), 403);
    const erro = await erroDe(apiCliente('/api/v1/admin', { esquema: Nota, navegar: vi.fn() }));
    expect([erro.codigo, erro.status]).toEqual(['sem_permissao', 403]);
  });

  it('AUTH-14 401 sessao_outro_dispositivo leva para / com o motivo, e lança o erro', async () => {
    responder(JSON.stringify({ erro: { codigo: 'sessao_outro_dispositivo', mensagem: 'Sua conta foi acessada em outro dispositivo' } }), 401);
    const navegar = vi.fn();
    const erro = await erroDe(apiCliente('/api/v1/notas', { esquema: Nota, navegar }));
    expect([erro.codigo, erro.status]).toEqual(['sessao_outro_dispositivo', 401]);
    expect(navegar.mock.calls).toEqual([['/?motivo=sessao_outro_dispositivo']]);
  });

  it('CASCA-36 corpo de erro só com o código também vale', async () => {
    responder(JSON.stringify({ erro: { codigo: 'limite_excedido' } }), 429);
    const erro = await erroDe(apiCliente('/api/v1/notas', { esquema: Nota, navegar: vi.fn() }));
    expect([erro.codigo, erro.status]).toEqual(['limite_excedido', 429]);
  });

  it.each([
    ['HTML de erro do proxy', '<html>502 Bad Gateway</html>', 502],
    ['JSON fora do formato', JSON.stringify({ message: 'Internal Server Error' }), 500],
    ['corpo vazio', '', 500],
  ])('CASCA-37 erro com %s lança erro_inesperado', async (_caso, corpo, status) => {
    responder(corpo, status);
    const erro = await erroDe(apiCliente('/api/v1/notas', { esquema: Nota, navegar: vi.fn() }));
    expect([erro.codigo, erro.status]).toEqual(['erro_inesperado', status]);
  });

  it.each([
    ['corpo que não casa com o esquema', JSON.stringify({ id: 1 })],
    ['corpo que não é JSON', 'ok'],
  ])('CASCA-37 resposta 2xx com %s lança erro_inesperado', async (_caso, corpo) => {
    responder(corpo, 200);
    const erro = await erroDe(apiCliente('/api/v1/notas/n1', { esquema: Nota, navegar: vi.fn() }));
    expect(erro.codigo).toBe('erro_inesperado');
  });

  it('CASCA-38 falha sem resposta (rede caída) lança falha_rede', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new TypeError('Failed to fetch'))));
    const erro = await erroDe(apiCliente('/api/v1/notas', { esquema: Nota, navegar: vi.fn() }));
    expect([erro.codigo, erro.status]).toEqual(['falha_rede', undefined]);
  });

  it('CASCA-39 resposta 401 leva a /?motivo=nao_autenticado e lança ErroApi', async () => {
    responder(JSON.stringify({ erro: { codigo: 'nao_autenticado', mensagem: 'Entre na sua conta para continuar.' } }), 401);
    const navegar = vi.fn();
    const erro = await erroDe(apiCliente('/api/v1/notas', { esquema: Nota, navegar }));
    expect(navegar.mock.calls).toEqual([['/?motivo=nao_autenticado']]);
    expect([erro.codigo, erro.status]).toEqual(['nao_autenticado', 401]);
  });

  it('ADMAUTH-10 401 nao_autenticado numa página do Admin leva a /admin/entrar', async () => {
    vi.stubGlobal('window', { location: { pathname: '/admin/admins' } });
    responder(JSON.stringify({ erro: { codigo: 'nao_autenticado', mensagem: 'Entre na sua conta para continuar.' } }), 401);
    const navegar = vi.fn();
    const erro = await erroDe(apiCliente('/api/v1/admin/admins', { esquema: Nota, navegar }));
    expect(navegar.mock.calls).toEqual([['/admin/entrar']]);
    expect(erro.codigo).toBe('nao_autenticado');
  });

  it('ADMAUTH-03 401 de login errado (credenciais_invalidas) não navega: o usuário fica na tela', async () => {
    responder(JSON.stringify({ erro: { codigo: 'credenciais_invalidas', mensagem: 'E-mail ou senha incorretos.' } }), 401);
    const navegar = vi.fn();
    const erro = await erroDe(apiCliente('/api/auth/sign-in/email', { metodo: 'POST', corpo: {}, esquema: Nota, navegar }));
    expect(navegar).not.toHaveBeenCalled();
    expect([erro.codigo, erro.status]).toEqual(['credenciais_invalidas', 401]);
  });

  it('CASCA-39 outros erros não navegam', async () => {
    responder(JSON.stringify({ erro: { codigo: 'sem_permissao' } }), 403);
    const navegar = vi.fn();
    await erroDe(apiCliente('/api/v1/notas', { esquema: Nota, navegar }));
    expect(navegar).not.toHaveBeenCalled();
  });

  it('CASCA-40 método com corpo envia JSON com Content-Type, no mesmo domínio e com o cookie', async () => {
    const espiao = responder(JSON.stringify({ id: 'n2', texto: 'Nova' }), 201);
    await apiCliente('/api/v1/notas', { metodo: 'POST', corpo: { texto: 'Nova' }, esquema: Nota, navegar: vi.fn() });
    const [url, init] = espiao.mock.calls[0] ?? [];
    expect(url).toBe('/api/v1/notas');
    expect(init?.method).toBe('POST');
    expect(init?.credentials).toBe('same-origin');
    expect(new Headers(init?.headers).get('Content-Type')).toBe('application/json');
    expect(init?.body).toBe(JSON.stringify({ texto: 'Nova' }));
  });

  it('CASCA-40 GET vai sem corpo, no mesmo domínio e com o cookie', async () => {
    const espiao = responder(JSON.stringify({ id: 'n1', texto: 'x' }));
    await apiCliente('/api/v1/notas/n1', { esquema: Nota, navegar: vi.fn() });
    const [, init] = espiao.mock.calls[0] ?? [];
    expect(init?.method).toBe('GET');
    expect(init?.credentials).toBe('same-origin');
    expect(init?.body).toBeUndefined();
  });

  it.each(['https://outro.site/api', '//outro.site/api', 'api/v1/notas'])('CASCA-40 recusa endereço fora do próprio app: %s', async (caminho) => {
    const espiao = responder('{}');
    await expect(apiCliente(caminho, { esquema: Nota, navegar: vi.fn() })).rejects.toThrow(TypeError);
    expect(espiao).not.toHaveBeenCalled();
  });
});
