import { CODIGOS_ERRO } from '@kofi/core';
import type { RespostaErro } from '@kofi/contracts';
import { obterAuth } from './auth';

/**
 * Repassa a requisição ao Better Auth. A 429 dele vira o corpo de erro do Kofi, com a mesma
 * espera em Retry-After e X-Retry-After (BASE-30).
 */
export async function responderAuth(requisicao: Request): Promise<Response> {
  const resposta = await obterAuth().handler(requisicao);
  if (resposta.status !== 429) return resposta;
  const espera = resposta.headers.get('x-retry-after') ?? '60';
  const corpo: RespostaErro = { erro: { codigo: 'limite_excedido', mensagem: CODIGOS_ERRO.limite_excedido.mensagem } };
  return Response.json(corpo, { status: 429, headers: { 'Retry-After': espera, 'X-Retry-After': espera } });
}
