import { FILA_IMPORTAR_ASSUNTOS, lerCsvArvore } from '@kofi/core';
import type { ConfirmacaoImportacaoArvoreRes, ImportacaoArvoreReq } from '@kofi/contracts';
import { criarImportacao } from '@kofi/db';
import { enviarJob } from '@kofi/integracoes';
import { garantirConcurso } from './previa-importacao-arvore';

/**
 * Confirmação da importação: confere o arquivo inteiro (ARVORE-15), guarda o arquivo numa importação
 * "Em andamento" e põe o job na fila do worker, que valida de novo e grava (ARVORE-04, ARVORE-28, ARVORE-29).
 */
export async function iniciarImportacaoArvore(
  pedido: ImportacaoArvoreReq & { adminId: string },
  databaseUrl: string,
): Promise<ConfirmacaoImportacaoArvoreRes> {
  await garantirConcurso(pedido.concursoId);
  const leitura = lerCsvArvore(pedido.conteudo);
  if (leitura.tipo === 'recusado') return leitura;

  const id = await criarImportacao({
    concursoId: pedido.concursoId,
    adminId: pedido.adminId,
    arquivoNome: pedido.arquivoNome,
    conteudo: pedido.conteudo,
    totalLinhas: leitura.linhas.length,
  });
  await enviarJob(databaseUrl, FILA_IMPORTAR_ASSUNTOS, { importacaoId: id });
  return { tipo: 'iniciada', id };
}
