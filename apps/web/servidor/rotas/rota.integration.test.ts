import { ErroDominio } from '@kofi/core';
import { obterPrisma, semear } from '@kofi/db';
import { definirCapturador } from '@kofi/integracoes';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { entrarComo, usarAmbienteWebDeTeste } from '../../teste/sessao';
import { logger } from '../log';
import { rotaAdmin, rotaAluno } from './rota';

const URL_ROTA = 'http://localhost:3000/api/v1/teste';
const semParametros = { params: Promise.resolve({}) };

function chamar(rota: ReturnType<typeof rotaAluno>, opcoes: { cookie?: string; corpo?: string; metodo?: string; url?: string } = {}) {
  const cabecalhos: Record<string, string> = {};
  if (opcoes.cookie) cabecalhos.cookie = opcoes.cookie;
  if (opcoes.corpo !== undefined) cabecalhos['content-type'] = 'application/json';
  return rota(
    new Request(opcoes.url ?? URL_ROTA, { method: opcoes.metodo ?? (opcoes.corpo === undefined ? 'GET' : 'POST'), headers: cabecalhos, body: opcoes.corpo }),
    semParametros,
  );
}

const servico = vi.fn(async () => ({ ok: true }));
const rotaDeAluno = rotaAluno({ saida: z.object({ ok: z.boolean() }), executar: servico });
const rotaDeAdmin = rotaAdmin({ saida: z.object({ ok: z.boolean() }), executar: servico });

// Os limites de login e de API vêm de configuracoes.
beforeAll(async () => {
  await semear(obterPrisma());
});

beforeEach(() => {
  usarAmbienteWebDeTeste();
  servico.mockClear();
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  definirCapturador(() => undefined);
});

describe('rotaAluno e rotaAdmin', () => {
  it('BASE-31 sem sessão válida responde 401 nao_autenticado com a mensagem de Q9', async () => {
    for (const cookie of [undefined, 'better-auth.session_token=forjado.assinatura']) {
      const resposta = await chamar(rotaDeAluno, { cookie });
      expect(resposta.status).toBe(401);
      expect(await resposta.json()).toEqual({ erro: { codigo: 'nao_autenticado', mensagem: 'Entre na sua conta para continuar.' } });
    }
    expect(servico).not.toHaveBeenCalled();
  });

  it('BASE-32 rotaAdmin com sessão de aluno responde 403 sem_permissao sem executar o serviço', async () => {
    const { cookie } = await entrarComo('aluno', 'aluno32@kofi.test');
    const resposta = await chamar(rotaDeAdmin, { cookie });
    expect(resposta.status).toBe(403);
    expect(await resposta.json()).toEqual({ erro: { codigo: 'sem_permissao', mensagem: 'Você não tem acesso a esta área.' } });
    expect(servico).not.toHaveBeenCalled();
  });

  it('BASE-33 rotaAluno com sessão de admin responde 403 sem_permissao sem executar o serviço', async () => {
    const { cookie } = await entrarComo('admin', 'admin33@kofi.test');
    const resposta = await chamar(rotaDeAluno, { cookie });
    expect(resposta.status).toBe(403);
    expect(((await resposta.json()) as { erro: { codigo: string } }).erro.codigo).toBe('sem_permissao');
    expect(servico).not.toHaveBeenCalled();
  });

  it('BASE-33 cada papel passa na própria rota', async () => {
    const aluno = await entrarComo('aluno', 'aluno33ok@kofi.test');
    const admin = await entrarComo('admin', 'admin33ok@kofi.test');
    expect((await chamar(rotaDeAluno, { cookie: aluno.cookie })).status).toBe(200);
    expect((await chamar(rotaDeAdmin, { cookie: admin.cookie })).status).toBe(200);
  });

  it.each(['aluno', 'admin'] as const)('BASE-34 sessão de %s com ativo = false responde 401 nao_autenticado', async (papel) => {
    const { cookie, usuarioId } = await entrarComo(papel, `inativo34-${papel}@kofi.test`);
    await obterPrisma().usuarios.update({ where: { id: usuarioId }, data: { ativo: false } });
    const resposta = await chamar(papel === 'aluno' ? rotaDeAluno : rotaDeAdmin, { cookie });
    expect(resposta.status).toBe(401);
    expect(((await resposta.json()) as { erro: { codigo: string } }).erro.codigo).toBe('nao_autenticado');
    expect(servico).not.toHaveBeenCalled();
  });

  it('BASE-35 entrada fora do schema responde 400 entrada_invalida com os campos e sem ecoar os valores', async () => {
    const { cookie } = await entrarComo('aluno', 'aluno35@kofi.test');
    const rota = rotaAluno({
      entrada: z.object({ email: z.email(), idade: z.number().int() }),
      saida: z.object({ ok: z.boolean() }),
      executar: servico,
    });
    const resposta = await chamar(rota, { cookie, corpo: JSON.stringify({ email: 'valor-secreto-nao-email', idade: 'vinte' }) });
    expect(resposta.status).toBe(400);
    const corpo = (await resposta.json()) as { erro: { codigo: string; mensagem: string; campos: { campo: string }[] } };
    expect(corpo.erro.codigo).toBe('entrada_invalida');
    expect(corpo.erro.mensagem).toBe('Confira os dados enviados e tente novamente.');
    expect(corpo.erro.campos.map((campo) => campo.campo).sort()).toEqual(['email', 'idade']);
    expect(JSON.stringify(corpo)).not.toMatch(/valor-secreto|vinte/);
    expect(servico).not.toHaveBeenCalled();
  });

  it('BASE-35 JSON inválido ou corpo acima de 1 MB respondem 400 entrada_invalida, sem ir ao Sentry', async () => {
    const capturar = vi.fn();
    definirCapturador(capturar);
    const { cookie } = await entrarComo('aluno', 'aluno35b@kofi.test');
    const rota = rotaAluno({ entrada: z.object({ nome: z.string() }), saida: z.object({ ok: z.boolean() }), executar: servico });
    for (const corpo of ['{ nao é json', JSON.stringify({ nome: 'x'.repeat(1024 * 1024 + 1) })]) {
      const resposta = await chamar(rota, { cookie, corpo });
      expect(resposta.status).toBe(400);
      expect(await resposta.json()).toMatchObject({ erro: { codigo: 'entrada_invalida', campos: [] } });
    }
    expect(capturar).not.toHaveBeenCalled();
  });

  it('BASE-35 em GET a entrada vem da query string', async () => {
    const { cookie } = await entrarComo('aluno', 'aluno35c@kofi.test');
    const rota = rotaAluno({
      entrada: z.object({ pagina: z.coerce.number().int().positive() }),
      saida: z.object({ pagina: z.number() }),
      executar: async ({ entrada }) => ({ pagina: entrada.pagina }),
    });
    expect(await (await chamar(rota, { cookie, url: `${URL_ROTA}?pagina=3` })).json()).toEqual({ pagina: 3 });
    expect((await chamar(rota, { cookie, url: `${URL_ROTA}?pagina=zero` })).status).toBe(400);
  });

  it('BASE-36 omite da resposta o campo que o schema de saída não declara', async () => {
    const { cookie } = await entrarComo('aluno', 'aluno36@kofi.test');
    const rota = rotaAluno({
      saida: z.object({ enunciado: z.string() }),
      executar: async () => ({ enunciado: 'Qual a capital?', gabarito: 'C' }),
    });
    const resposta = await chamar(rota, { cookie });
    expect(await resposta.json()).toEqual({ enunciado: 'Qual a capital?' });
  });

  it.each([
    ['sem_permissao', 403],
    ['limite_excedido', 429],
    ['entrada_invalida', 400],
  ] as const)('BASE-37 ErroDominio(%s) responde %i com codigo e mensagem da lista', async (codigo, status) => {
    const { cookie } = await entrarComo('aluno', `aluno37-${codigo}@kofi.test`);
    const rota = rotaAluno({
      saida: z.object({}),
      executar: async () => {
        throw new ErroDominio(codigo, { motivo: 'teste' });
      },
    });
    const resposta = await chamar(rota, { cookie });
    expect(resposta.status).toBe(status);
    expect(await resposta.json()).toEqual({ erro: { codigo, mensagem: new ErroDominio(codigo).message } });
  });

  it('BASE-38 erro que não é ErroDominio responde 500 erro_interno sem stack e vai ao Sentry', async () => {
    const capturar = vi.fn();
    definirCapturador(capturar);
    const { cookie } = await entrarComo('aluno', 'aluno38@kofi.test');
    const falha = new Error('detalhe interno que não pode vazar');
    const rota = rotaAluno({
      saida: z.object({}),
      executar: async () => {
        throw falha;
      },
    });
    const resposta = await chamar(rota, { cookie });
    expect(resposta.status).toBe(500);
    const texto = await resposta.text();
    expect(JSON.parse(texto)).toEqual({
      erro: { codigo: 'erro_interno', mensagem: 'Algo deu errado do nosso lado. Tente novamente em instantes.' },
    });
    expect(texto).not.toMatch(/detalhe interno|at |\.ts/);
    expect(capturar).toHaveBeenCalledWith(falha, expect.anything());
  });

  it('BASE-38 saída que não passa no schema também responde 500 erro_interno', async () => {
    const { cookie } = await entrarComo('aluno', 'aluno38b@kofi.test');
    const rota = rotaAluno({ saida: z.object({ total: z.number() }), executar: async () => ({ total: 'muitos' }) as never });
    expect((await chamar(rota, { cookie })).status).toBe(500);
  });

  it('BASE-43 grava uma linha de log por requisição com rota, método, status, duração e requestId, que volta em x-request-id', async () => {
    const { cookie, usuarioId } = await entrarComo('aluno', 'aluno43@kofi.test');
    const registrar = vi.spyOn(logger, 'info');
    const resposta = await chamar(rotaDeAluno, { cookie });
    const requestId = resposta.headers.get('x-request-id');
    expect(requestId).toMatch(/^[0-9a-f-]{36}$/);
    expect(registrar).toHaveBeenCalledTimes(1);
    expect(registrar.mock.calls[0]?.[0]).toEqual({
      requestId,
      rota: '/api/v1/teste',
      metodo: 'GET',
      status: 200,
      duracaoMs: expect.any(Number),
      usuarioId,
    });
  });

  it('BASE-43 a resposta de erro também leva x-request-id e linha de log', async () => {
    const registrar = vi.spyOn(logger, 'info');
    const resposta = await chamar(rotaDeAluno);
    expect(resposta.headers.get('x-request-id')).toMatch(/^[0-9a-f-]{36}$/);
    expect(registrar.mock.calls[0]?.[0]).toMatchObject({ status: 401, metodo: 'GET', rota: '/api/v1/teste' });
  });

  it('BASE-39 a 121ª requisição do mesmo usuário em 1 minuto responde 429 limite_excedido com Retry-After', async () => {
    const { cookie } = await entrarComo('aluno', 'aluno39@kofi.test');
    const status = [];
    for (let vez = 0; vez < 120; vez += 1) status.push((await chamar(rotaDeAluno, { cookie })).status);
    expect(status.every((codigo) => codigo === 200)).toBe(true);
    const resposta = await chamar(rotaDeAluno, { cookie });
    expect(resposta.status).toBe(429);
    expect(await resposta.json()).toEqual({
      erro: { codigo: 'limite_excedido', mensagem: 'Muitas tentativas. Aguarde um instante e tente novamente.' },
    });
    expect(Number(resposta.headers.get('retry-after'))).toBeGreaterThan(0);
    expect(servico).toHaveBeenCalledTimes(120);
  }, 60_000);
});
