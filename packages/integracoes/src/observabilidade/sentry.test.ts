import { describe, expect, it } from 'vitest';
import { limparBreadcrumb, limparEventoSentry, opcoesSentry } from './sentry.ts';

describe('limparEventoSentry', () => {
  it('BASE-42 tira corpo, cookies, query string, authorization, cookie e IP do evento', () => {
    const evento = limparEventoSentry({
      request: {
        url: 'https://kofi.test/api/v1/perfil?cpf=123&token=abc',
        data: { senha: 'x' },
        cookies: { sessao: 'abc' },
        query_string: 'cpf=123',
        headers: { Authorization: 'Bearer abc', cookie: 'sessao=abc', 'user-agent': 'teste' },
      },
      user: { ip_address: '203.0.113.9' },
    });
    expect(evento.request).toEqual({ url: 'https://kofi.test/api/v1/perfil', headers: { 'user-agent': 'teste' } });
    expect(evento.user).toEqual({});
  });

  it('BASE-42 troca chaves sensíveis em extra e contexts por [REDACTED]', () => {
    const evento = limparEventoSentry({
      extra: { entrada: { cpf: '123', nome: 'Ana' } },
      contexts: { aluno: { email: 'a@b.c', plano: 'free' } },
    });
    expect(evento.extra).toEqual({ entrada: { cpf: '[REDACTED]', nome: 'Ana' } });
    expect(evento.contexts).toEqual({ aluno: { email: '[REDACTED]', plano: 'free' } });
  });
});

describe('limparBreadcrumb', () => {
  it('BASE-42 tira a query string da URL de um breadcrumb', () => {
    const migalha = limparBreadcrumb({ category: 'fetch', data: { url: 'https://api.test/x?token=abc', status_code: 200 } });
    expect(migalha.data).toEqual({ url: 'https://api.test/x', status_code: 200 });
  });

  it('BASE-42 remove os dados de um breadcrumb HTTP com cabeçalhos', () => {
    const migalha = limparBreadcrumb({ category: 'http', data: { url: 'https://api.test/x', headers: { authorization: 'abc' } } });
    expect(migalha).toEqual({ category: 'http' });
  });
});

describe('opcoesSentry', () => {
  it('BASE-42 desliga a coleta de usuário, cookies, cabeçalhos, corpos e query string', () => {
    expect(opcoesSentry('http://chave@127.0.0.1:9/1').dataCollection).toMatchObject({
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false,
    });
  });
});
