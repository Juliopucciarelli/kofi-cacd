import { FILA_IMPORTAR_QUESTOES, lerCsvQuestoes } from '@kofi/core';
import type { ConfirmacaoImportacaoRes, ImportacaoReq } from '@kofi/contracts';
import { iniciarImportacao } from '../importacao/iniciar-importacao';

/** Confirmação da importação de questões: a importação "Em andamento" e o job na fila questoes.importar (IMPQ-04, IMPQ-15, IMPQ-21). */
export function iniciarImportacaoQuestoes(pedido: ImportacaoReq & { adminId: string; ip: string | null }, databaseUrl: string): Promise<ConfirmacaoImportacaoRes> {
  return iniciarImportacao({ tipo: 'questoes', fila: FILA_IMPORTAR_QUESTOES, ler: lerCsvQuestoes }, pedido, databaseUrl);
}
