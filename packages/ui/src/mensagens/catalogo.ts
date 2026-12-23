import { CODIGOS_ERRO, type CodigoErro } from '@kofi/core';

export type Mensagem = { tipo: 'sucesso' | 'informacao' | 'aviso' | 'erro'; titulo?: string; texto: string };

/** Chaves que um erro pode ter no cliente: os códigos da API e as duas falhas do próprio cliente. */
export type ChaveErroCliente = CodigoErro | 'falha_rede' | 'erro_inesperado';

/** Faltar a chave de um código de CODIGOS_ERRO quebra o typecheck (CASCA-32). */
export type CatalogoMensagens = Record<ChaveErroCliente, Mensagem> & Record<string, Mensagem>;

// O texto de cada erro da API é escrito uma vez, em CODIGOS_ERRO.
const daApi = (codigo: CodigoErro): Mensagem => ({ tipo: 'erro', texto: CODIGOS_ERRO[codigo].mensagem });

/** Todos os textos de feedback da interface, por chave (front-feedback.md §4). */
export const MENSAGENS = {
  nao_autenticado: daApi('nao_autenticado'),
  sem_permissao: daApi('sem_permissao'),
  sem_acesso: daApi('sem_acesso'),
  entrada_invalida: daApi('entrada_invalida'),
  limite_excedido: daApi('limite_excedido'),
  erro_interno: daApi('erro_interno'),
  credenciais_invalidas: daApi('credenciais_invalidas'),
  acesso_bloqueado: daApi('acesso_bloqueado'),
  conta_desativada: daApi('conta_desativada'),
  falha_rede: { tipo: 'erro', titulo: 'Sem conexão', texto: 'Verifique sua internet e tente novamente.' },
  erro_inesperado: { tipo: 'erro', texto: 'Algo deu errado. Tente novamente.' },
} as const satisfies CatalogoMensagens;

export type ChaveMensagem = keyof typeof MENSAGENS;

export function ehChaveMensagem(valor: string): valor is ChaveMensagem {
  return Object.hasOwn(MENSAGENS, valor);
}
