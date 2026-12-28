'use client';

import type { UltimaImportacaoRes } from '@kofi/contracts';
import type { ReactNode } from 'react';
import { AcompanhamentoDeImportacao } from '../_importacao/acompanhamento-importacao';
import { PaginaComImportacao } from '../_importacao/pagina-com-importacao';
import { TelaImportacao } from '../_importacao/tela-importacao';
import { chaveDaUltimaImportacao } from '../_importacao/ultima-importacao';
import { ImportadorQuestoes } from './importador-questoes';

const ROTULOS = ['Criadas', 'Alteradas', 'Mantidas', 'Recusadas'] as const;
const URL_ULTIMA = '/api/v1/admin/questoes/importacoes/ultima';

type PropsTela = {
  concursos: { valor: string; rotulo: string }[];
  concursoId: string;
  ultima: UltimaImportacaoRes;
  /** Os totais por tipo, que vêm da página do servidor. */
  children?: ReactNode;
};

/**
 * Questões: "Importar", o concurso no topo, a faixa da última importação e os totais por tipo; o importador do
 * CSV e o acompanhamento ficam no modal "Importar questões" (ADMIMP-07, IMPQ-04, IMPQ-18, IMPQ-19).
 */
export function TelaQuestoes({ concursos, concursoId, ultima, children }: PropsTela) {
  return (
    <PaginaComImportacao
      titulo="Questões"
      tituloModal="Importar questões"
      concursos={concursos}
      concursoId={concursoId}
      ultima={ultima}
      tipo="questoes"
      rotaPagina="/admin/questoes"
      urlUltima={URL_ULTIMA}
      importacao={(aoMudarEstado) => (
        <TelaImportacao
          chaveUltima={chaveDaUltimaImportacao('questoes', concursoId)}
          aoMudarEstado={aoMudarEstado}
          acompanhamento={(aoTerminar) => (
            <AcompanhamentoDeImportacao concursoId={concursoId} inicial={ultima} aoTerminar={aoTerminar} tipo="questoes" urlUltima={URL_ULTIMA} rotulosContagens={ROTULOS} />
          )}
          importador={(aoIniciar, aoMudar) => <ImportadorQuestoes concursos={concursos} concursoId={concursoId} aoIniciar={aoIniciar} aoMudarEstado={aoMudar} />}
        />
      )}
    >
      {children}
    </PaginaComImportacao>
  );
}
