import { ErroDominio, FILA_IMPORTAR_RAIOX, lerCsvRaioX } from '@kofi/core';
import type { ConfirmacaoImportacaoRaioXRes, ImportacaoRaioXReq } from '@kofi/contracts';
import { criarImportacao, marcarImportacaoFalhou } from '@kofi/db';
import { enviarJob } from '@kofi/integracoes';
import { garantirConcurso } from './previa-importacao-raiox';

/**
 * Confirmação da importação: confere o arquivo inteiro (ARVORE-15), guarda o arquivo numa importação
 * "Em andamento" e põe o job na fila do worker, que valida de novo e grava (ARVORE-04, ARVORE-28,
 * ARVORE-29). Com outra em andamento no concurso, recusa sem enfileirar (ARVORE-20, ARVORE-27); se o
 * job não sai, a importação fecha como "falhou" (ARVORE-16).
 */
export async function iniciarImportacaoRaioX(
  pedido: ImportacaoRaioXReq & { adminId: string; ip: string | null },
  databaseUrl: string,
): Promise<ConfirmacaoImportacaoRaioXRes> {
  await garantirConcurso(pedido.concursoId);
  const leitura = lerCsvRaioX(pedido.conteudo);
  if (leitura.tipo === 'recusado') return leitura;

  const id = await criarImportacao({
    concursoId: pedido.concursoId,
    adminId: pedido.adminId,
    arquivoNome: pedido.arquivoNome,
    conteudo: pedido.conteudo,
    totalLinhas: leitura.linhas.length,
    ip: pedido.ip,
  });
  if (id === null) throw new ErroDominio('importacao_em_andamento');
  try {
    await enviarJob(databaseUrl, FILA_IMPORTAR_RAIOX, { importacaoId: id });
  } catch (erro) {
    await marcarImportacaoFalhou(id);
    throw erro;
  }
  return { tipo: 'iniciada', id };
}
