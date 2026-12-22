import { CODIGOS_ERRO } from '@kofi/core';
import { describe, expect, it } from 'vitest';
import { MENSAGENS } from './catalogo';
import { mensagemDoErro } from './mensagem-do-erro';

describe('mensagemDoErro', () => {
  it('CASCA-32 o catálogo tem uma chave para cada código de CODIGOS_ERRO, mais falha_rede e erro_inesperado', () => {
    expect(Object.keys(MENSAGENS).sort()).toEqual([...Object.keys(CODIGOS_ERRO), 'falha_rede', 'erro_inesperado'].sort());
    for (const [codigo, { mensagem }] of Object.entries(CODIGOS_ERRO)) {
      expect(MENSAGENS[codigo as keyof typeof CODIGOS_ERRO].texto).toBe(mensagem);
    }
  });

  it('CASCA-33 código com chave no catálogo devolve a entrada dele', () => {
    expect(mensagemDoErro({ codigo: 'sem_permissao', status: 403 })).toEqual(MENSAGENS.sem_permissao);
    expect(mensagemDoErro({ codigo: 'falha_rede' })).toEqual(MENSAGENS.falha_rede);
  });

  it('CASCA-33 código ausente ou desconhecido devolve erro_inesperado: "Algo deu errado. Tente novamente."', () => {
    for (const erro of [{ codigo: 'codigo_novo_do_servidor' }, {}, new Error('falhou'), 'texto', null, undefined, { codigo: 42 }]) {
      expect(mensagemDoErro(erro)).toEqual({ tipo: 'erro', texto: 'Algo deu errado. Tente novamente.' });
    }
  });

  it('CASCA-33 o texto devolvido nunca traz o código, o status nem a mensagem do servidor', () => {
    const doServidor = { codigo: 'erro_interno', status: 500, mensagem: 'PrismaClientKnownRequestError P2002' };
    const desconhecido = { codigo: 'quebrou_tudo', status: 502, mensagem: 'Bad gateway upstream' };
    for (const erro of [doServidor, desconhecido]) {
      const { titulo = '', texto } = mensagemDoErro(erro);
      for (const proibido of [erro.codigo, String(erro.status), erro.mensagem]) {
        expect(`${titulo} ${texto}`).not.toContain(proibido);
      }
    }
    for (const [chave, { texto }] of Object.entries(MENSAGENS)) {
      expect(texto).not.toContain(chave);
      expect(texto).not.toMatch(/\b\d{3}\b/);
    }
  });
});
