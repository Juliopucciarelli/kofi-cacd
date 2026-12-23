import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { AmbienteWeb, AmbienteWorker, lerAmbiente } from './ambiente.ts';

const SEGREDO = 'segredo-que-nunca-pode-aparecer-0123456789';

const ambienteValido = {
  NODE_ENV: 'test',
  DATABASE_URL: 'postgresql://kofi:kofi@127.0.0.1:5432/kofi',
  CHAVE_CIFRA_DADOS: Buffer.alloc(32, 7).toString('base64'),
  CHAVE_HASH_CPF: SEGREDO,
  BETTER_AUTH_SECRET: SEGREDO,
  BETTER_AUTH_URL: 'http://localhost:3000',
};

function mensagemDoErro(acao: () => unknown): string {
  try {
    acao();
  } catch (erro) {
    return (erro as Error).message;
  }
  throw new Error('esperava um erro');
}

describe('lerAmbiente', () => {
  it.each([
    ['web', AmbienteWeb],
    ['worker', AmbienteWorker],
  ] as const)('BASE-09 o %s recusa iniciar sem DATABASE_URL, citando o nome', (_app, schema) => {
    const env = { ...ambienteValido, DATABASE_URL: undefined };
    expect(mensagemDoErro(() => lerAmbiente(schema, env))).toContain('DATABASE_URL');
  });

  it('BASE-09 o web recusa BETTER_AUTH_SECRET curto, citando o nome e nunca o valor', () => {
    const curto = 'curto-demais-123';
    const mensagem = mensagemDoErro(() => lerAmbiente(AmbienteWeb, { ...ambienteValido, BETTER_AUTH_SECRET: curto }));
    expect(mensagem).toContain('BETTER_AUTH_SECRET');
    expect(mensagem).not.toContain(curto);
  });

  it('BASE-09 recusa CHAVE_CIFRA_DADOS que não tem 32 bytes, sem mostrar o valor', () => {
    const chave = Buffer.alloc(16, 1).toString('base64');
    const mensagem = mensagemDoErro(() => lerAmbiente(AmbienteWorker, { ...ambienteValido, CHAVE_CIFRA_DADOS: chave }));
    expect(mensagem).toContain('CHAVE_CIFRA_DADOS');
    expect(mensagem).not.toContain(chave);
  });

  it('BASE-09 cita todas as variáveis inválidas de uma vez, sem nenhum valor', () => {
    const mensagem = mensagemDoErro(() =>
      lerAmbiente(AmbienteWeb, { ...ambienteValido, DATABASE_URL: `mysql://${SEGREDO}@x/kofi`, BETTER_AUTH_URL: SEGREDO }),
    );
    expect(mensagem).toContain('DATABASE_URL');
    expect(mensagem).toContain('BETTER_AUTH_URL');
    expect(mensagem).not.toContain(SEGREDO);
  });

  it('BASE-09 aceita um ambiente completo, com SENTRY_DSN e Google vazios', () => {
    const ambiente = lerAmbiente(AmbienteWeb, { ...ambienteValido, SENTRY_DSN: '', GOOGLE_CLIENT_ID: '' });
    expect(ambiente.SENTRY_DSN).toBeUndefined();
    expect(ambiente.GOOGLE_CLIENT_ID).toBeUndefined();
    expect(ambiente.DATABASE_URL).toBe(ambienteValido.DATABASE_URL);
  });
});

describe('.env.example', () => {
  const chavesDoExemplo = readFileSync(new URL('../../../.env.example', import.meta.url), 'utf8')
    .split('\n')
    .map((linha) => /^([A-Z0-9_]+)=(.*)$/.exec(linha))
    .filter((par) => par !== null);

  it('BASE-10 lista cada variável que web e worker leem', () => {
    const nomes = chavesDoExemplo.map((par) => par[1]);
    const lidas = new Set([...Object.keys(AmbienteWeb.shape), ...Object.keys(AmbienteWorker.shape)]);
    expect(nomes).toEqual(expect.arrayContaining([...lidas]));
  });

  it('BASE-10 não traz valor real nos segredos', () => {
    const segredos = ['CHAVE_CIFRA_DADOS', 'CHAVE_HASH_CPF', 'BETTER_AUTH_SECRET', 'GOOGLE_CLIENT_SECRET', 'SENTRY_DSN', 'RESEND_API_KEY'];
    for (const par of chavesDoExemplo) {
      if (segredos.includes(par[1] ?? '')) expect(par[2], par[1]).toBe('');
    }
    const urls = chavesDoExemplo.filter((par) => par[1]?.startsWith('DATABASE_URL'));
    for (const par of urls) expect(par[2], par[1]).toContain('usuario:senha@');
  });
});
