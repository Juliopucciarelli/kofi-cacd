import { ErroDominio, type Leitura } from '@kofi/core';
import type { ConfirmacaoImportacaoRes, ImportacaoReq } from '@kofi/contracts';
import { criarImportacao, marcarImportacaoFalhou } from '@kofi/db';
import { enviarJob } from '@kofi/integracoes';
import { garantirConcurso } from './concursos';

/** O que distingue cada importação na confirmação: a tabela que grava, a fila do job e a leitura do arquivo (linhas do CSV ou arquivos .md). */
export interface TipoDeImportacao {
  tipo: 'assuntos' | 'questoes' | 'conteudos';
  fila: string;
  ler: (conteudo: string) => Leitura<unknown>;
}

/**
 * Confirmação de uma importação: confere o arquivo inteiro (ARVORE-15, IMPQ-15), guarda o arquivo numa
 * importação "Em andamento" e põe o job na fila do worker, que valida de novo e grava (ARVORE-04,
 * ARVORE-28, IMPQ-04, IMPQ-21). Com outra em andamento no concurso, recusa sem enfileirar (ARVORE-20,
 * IMPQ-20); se o job não sai, a importação fecha como "falhou" (ARVORE-16, IMPQ-16).
 */
export async function iniciarImportacao(
  { tipo, fila, ler }: TipoDeImportacao,
  pedido: ImportacaoReq & { adminId: string; ip: string | null },
  databaseUrl: string,
): Promise<ConfirmacaoImportacaoRes> {
  await garantirConcurso(pedido.concursoId);
  const leitura = ler(pedido.conteudo);
  if (leitura.tipo === 'recusado') return leitura;

  const id = await criarImportacao({
    concursoId: pedido.concursoId,
    adminId: pedido.adminId,
    arquivoNome: pedido.arquivoNome,
    conteudo: pedido.conteudo,
    totalLinhas: leitura.linhas.length,
    ip: pedido.ip,
    tipo,
  });
  if (id === null) throw new ErroDominio('importacao_em_andamento');
  try {
    await enviarJob(databaseUrl, fila, { importacaoId: id });
  } catch (erro) {
    await marcarImportacaoFalhou(id);
    throw erro;
  }
  return { tipo: 'iniciada', id };
}
