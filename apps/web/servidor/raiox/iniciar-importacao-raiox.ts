import { FILA_IMPORTAR_RAIOX, lerCsvRaioX } from '@kofi/core';
import type { ConfirmacaoImportacaoRes, ImportacaoReq } from '@kofi/contracts';
import { iniciarImportacao } from '../importacao/iniciar-importacao';

/** Confirmação da importação do Raio X (ARVORE-04, ARVORE-15, ARVORE-16, ARVORE-20, ARVORE-27 a ARVORE-29). */
export function iniciarImportacaoRaioX(pedido: ImportacaoReq & { adminId: string; ip: string | null }, databaseUrl: string): Promise<ConfirmacaoImportacaoRes> {
  return iniciarImportacao({ tipo: 'assuntos', fila: FILA_IMPORTAR_RAIOX, ler: lerCsvRaioX }, pedido, databaseUrl);
}
