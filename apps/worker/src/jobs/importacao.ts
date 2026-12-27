import type { Leitura, LinhaCsv } from '@kofi/core';
import { iniciarProcessamento, lerImportacao, marcarImportacaoFalhou, registrarAvancoImportacao } from '@kofi/db';

export interface DadosImportacao {
  importacaoId: string;
}

/**
 * Os passos de um tipo de importação: ler o arquivo, analisar contra o banco de agora, contar os pacotes e
 * gravar. Os itens lidos são as linhas do CSV, ou os arquivos .md das apostilas.
 */
export interface PassosImportacao<A, L = LinhaCsv> {
  ler: (conteudo: string) => Leitura<L>;
  analisar: (linhas: L[], concursoId: string) => Promise<A>;
  contarPacotes: (analise: A) => number;
  gravar: (importacao: { id: string; concursoId: string }, analise: A, aoAvancar: (processados: number) => Promise<void>) => Promise<void>;
}

/**
 * Grava a importação confirmada: valida o arquivo guardado de novo contra o banco de agora e grava numa
 * transação só (ARVORE-28, IMPQ-21). Devolve o status em que a encontrou: só a "em andamento" é gravada.
 */
export async function processarImportacao<A, L = LinhaCsv>(importacaoId: string, passos: PassosImportacao<A, L>): Promise<'gravada' | 'concluida' | 'ignorada'> {
  const importacao = await lerImportacao(importacaoId);
  if (importacao?.status === 'concluida') return 'concluida';
  if (importacao?.status !== 'em_andamento') return 'ignorada';
  const leitura = passos.ler(importacao.conteudo);
  if (leitura.tipo === 'recusado') throw new Error(`arquivo da importação ${importacaoId} recusado: ${leitura.motivo}`);

  const analise = await passos.analisar(leitura.linhas, importacao.concursoId);
  await iniciarProcessamento(importacao.id, passos.contarPacotes(analise));
  await passos.gravar(importacao, analise, (processados) => registrarAvancoImportacao(importacao.id, processados));
  return 'gravada';
}

/**
 * As tentativas de um job de importação: 3 (a 1ª e 2 retentativas, com espera crescente a partir de 30 s),
 * 15 min cada. Esgotadas, a importação fecha como "falhou" sem nenhuma linha gravada (ARVORE-16, IMPQ-16).
 */
export const TENTATIVAS_IMPORTACAO = {
  aoEsgotar: ({ importacaoId }: DadosImportacao) => marcarImportacaoFalhou(importacaoId),
  retryLimit: 2,
  retryDelay: 30,
  retryBackoff: true,
  expireInSeconds: 15 * 60,
};
