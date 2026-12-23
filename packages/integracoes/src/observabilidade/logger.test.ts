import { describe, expect, it } from 'vitest';
import { CHAVES_SENSIVEIS } from './chaves-sensiveis.ts';
import { criarLogger } from './logger.ts';

function loggerEmMemoria() {
  const linhas: string[] = [];
  const logger = criarLogger('teste', { write: (linha: string) => void linhas.push(linha) });
  const ultima = () => JSON.parse(linhas.at(-1) ?? '{}') as Record<string, unknown>;
  return { logger, linhas, ultima };
}

const VALOR = 'valor-secreto-123';

describe('criarLogger', () => {
  it.each(CHAVES_SENSIVEIS)('BASE-41 grava [REDACTED] no lugar de %s no primeiro nível', (chave) => {
    const { logger, linhas, ultima } = loggerEmMemoria();
    logger.info({ [chave]: VALOR }, 'evento');
    expect(ultima()[chave]).toBe('[REDACTED]');
    expect(linhas.join('')).not.toContain(VALOR);
  });

  it.each(CHAVES_SENSIVEIS)('BASE-41 grava [REDACTED] no lugar de %s em qualquer nível de aninhamento', (chave) => {
    const { logger, linhas } = loggerEmMemoria();
    logger.info({ a: { b: { c: { d: { [chave]: VALOR } } } }, lista: [{ x: [{ [chave]: VALOR }] }] }, 'evento');
    const saida = linhas.join('');
    expect(saida).not.toContain(VALOR);
    expect(saida.match(/\[REDACTED\]/g)).toHaveLength(2);
  });

  it('BASE-41 vale para maiúsculas e para os vínculos de um logger filho', () => {
    const { logger, linhas } = loggerEmMemoria();
    logger.child({ usuario: { Email: VALOR } }).info({ headers: { Authorization: VALOR, Cookie: VALOR } }, 'pedido');
    expect(linhas.join('')).not.toContain(VALOR);
  });

  it('AUTH-21 os tokens do Google não saem no log, nos nomes do Google e nos do Better Auth', () => {
    const { logger, linhas } = loggerEmMemoria();
    logger.error({ conta: { accessToken: VALOR, refreshToken: VALOR, idToken: VALOR }, resposta: { access_token: VALOR, refresh_token: VALOR, id_token: VALOR } }, 'falha');
    const saida = linhas.join('');
    expect(saida).not.toContain(VALOR);
    expect(saida.match(/\[REDACTED\]/g)).toHaveLength(6);
  });

  it('BASE-41 mantém as chaves que não são sensíveis', () => {
    const { logger, ultima } = loggerEmMemoria();
    logger.info({ rota: '/api/v1/teste', status: 200, dados: { concurso: 'CACD' } }, 'ok');
    expect(ultima()).toMatchObject({ rota: '/api/v1/teste', status: 200, dados: { concurso: 'CACD' }, msg: 'ok' });
  });
});
