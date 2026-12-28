'use client';

import type { UltimaImportacaoRes } from '@kofi/contracts';
import { CabecalhoPagina } from '@kofi/ui';
import { Fragment, type ReactNode } from 'react';
import { FaixaUltimaImportacao } from './faixa-importacao';
import type { EstadoImportador } from './importador-csv';
import { ModalImportacao } from './modal-importacao';
import { SeletorConcurso } from './seletor-concurso';

type PropsPagina = {
  /** O título da página, como "Raio X". */
  titulo: string;
  /** O título do modal, como "Importar Raio X". */
  tituloModal: string;
  concursos: { valor: string; rotulo: string }[];
  concursoId: string;
  ultima: UltimaImportacaoRes;
  /** A chave da consulta da última importação, por tipo. */
  tipo: string;
  rotaPagina: string;
  urlUltima: string;
  /** A ação primária da página, à direita de "Importar", como "Nova apostila". */
  acaoPrincipal?: ReactNode;
  /** A tela do modal: o acompanhamento completo e o importador. */
  importacao: (aoMudarEstado: (estado: EstadoImportador) => void) => ReactNode;
  /** O conteúdo principal, como a lista ou os totais. */
  children?: ReactNode;
};

/**
 * O padrão das páginas de importação do Admin (front-componentes-e-layout.md §5): o cabeçalho com "Importar",
 * o concurso no topo, a faixa da última importação e o conteúdo principal; a importação abre no modal, que
 * remonta a tela a cada concurso (ADMIMP-01 a ADMIMP-09, ADMIMP-17).
 */
export function PaginaComImportacao({
  titulo,
  tituloModal,
  concursos,
  concursoId,
  ultima,
  tipo,
  rotaPagina,
  urlUltima,
  acaoPrincipal,
  importacao,
  children,
}: PropsPagina) {
  return (
    <div className="flex flex-col gap-6">
      <CabecalhoPagina
        titulo={titulo}
        acoes={
          concursoId && (
            <div className="flex flex-wrap items-center gap-2">
              <ModalImportacao titulo={tituloModal}>{(aoMudarEstado) => <Fragment key={concursoId}>{importacao(aoMudarEstado)}</Fragment>}</ModalImportacao>
              {acaoPrincipal}
            </div>
          )
        }
      />
      <div className="max-w-sm">
        <SeletorConcurso key={concursoId} concursos={concursos} concursoId={concursoId} rotaPagina={rotaPagina} />
      </div>
      {concursoId && <FaixaUltimaImportacao tipo={tipo} concursoId={concursoId} urlUltima={urlUltima} inicial={ultima} />}
      {children}
    </div>
  );
}
