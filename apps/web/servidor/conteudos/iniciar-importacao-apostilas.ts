import { FILA_IMPORTAR_APOSTILAS, lerConteudoGuardado } from '@kofi/core';
import type { ConfirmacaoImportacaoRes, ImportacaoApostilasReq } from '@kofi/contracts';
import { iniciarImportacao } from '../importacao/iniciar-importacao';

/**
 * Confirmação da importação de apostilas: a lista de arquivos guardada como JSON numa importação "Em
 * andamento" e o job na fila conteudos.importar, que valida de novo e grava (CONTEUDO-02, CONTEUDO-08).
 */
export function iniciarImportacaoApostilas(
  { concursoId, arquivos, adminId, ip }: ImportacaoApostilasReq & { adminId: string; ip: string | null },
  databaseUrl: string,
): Promise<ConfirmacaoImportacaoRes> {
  return iniciarImportacao(
    { tipo: 'conteudos', fila: FILA_IMPORTAR_APOSTILAS, ler: lerConteudoGuardado, erroEmAndamento: 'importacao_apostilas_em_andamento' },
    { concursoId, arquivoNome: `${arquivos.length.toLocaleString('pt-BR')} arquivos .md`, conteudo: JSON.stringify(arquivos), adminId, ip },
    databaseUrl,
  );
}
