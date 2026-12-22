import { CODIGOS_ERRO } from '@kofi/core';
import { type ChaveErroCliente, MENSAGENS, type Mensagem } from './catalogo.js';

const CHAVES_ERRO: ReadonlySet<string> = new Set<ChaveErroCliente>([
  ...(Object.keys(CODIGOS_ERRO) as ChaveErroCliente[]),
  'falha_rede',
  'erro_inesperado',
]);

/** Só o `codigo` do erro é lido; código ausente ou desconhecido vira `erro_inesperado` (CASCA-33). */
export function chaveDoErro(erro: unknown): ChaveErroCliente {
  const codigo = typeof erro === 'object' && erro !== null && 'codigo' in erro ? erro.codigo : undefined;
  return typeof codigo === 'string' && CHAVES_ERRO.has(codigo) ? (codigo as ChaveErroCliente) : 'erro_inesperado';
}

/** A mensagem do catálogo para um erro. Nunca o texto do servidor, o código ou o status. */
export function mensagemDoErro(erro: unknown): Mensagem {
  return MENSAGENS[chaveDoErro(erro)];
}
