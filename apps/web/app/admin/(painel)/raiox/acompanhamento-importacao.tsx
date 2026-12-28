'use client';

import { AcompanhamentoDeImportacao, type PropsAcompanhamento } from '../_importacao/acompanhamento-importacao';
import { chaveDaUltimaImportacao } from '../_importacao/ultima-importacao';

const ROTULOS = ['Criados', 'Alterados', 'Mantidos', 'Recusados'] as const;

/** A chave da consulta da última importação do Raio X do concurso, que a confirmação manda reler. */
export const chaveUltimaImportacao = (concursoId: string) => chaveDaUltimaImportacao('raiox', concursoId);

/** A última importação do Raio X do concurso (ARVORE-25, ARVORE-26). */
export function AcompanhamentoImportacao(props: PropsAcompanhamento) {
  return <AcompanhamentoDeImportacao {...props} tipo="raiox" urlUltima="/api/v1/admin/raiox/importacoes/ultima" rotulosContagens={ROTULOS} />;
}
