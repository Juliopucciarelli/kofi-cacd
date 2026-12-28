'use client';

import type { UltimaImportacaoRes } from '@kofi/contracts';
import { CabecalhoPagina, classesBotao } from '@kofi/ui';
import { Plus } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { AcompanhamentoDeImportacao } from '../_importacao/acompanhamento-importacao';
import { FaixaUltimaImportacao } from '../_importacao/faixa-importacao';
import { ModalImportacao } from '../_importacao/modal-importacao';
import { SeletorConcurso } from '../_importacao/seletor-concurso';
import { TelaImportacao } from '../_importacao/tela-importacao';
import { chaveDaUltimaImportacao } from '../_importacao/ultima-importacao';
import { ImportadorApostilas } from './importador-apostilas';

const ROTULOS = ['Criadas', 'Alteradas', 'Mantidas', 'Recusadas'] as const;
const ROTA = '/admin/conteudos';
const URL_ULTIMA = `/api/v1${ROTA}/importacoes/ultima`;

type PropsTela = {
  concursos: { valor: string; rotulo: string }[];
  concursoId: string;
  ultima: UltimaImportacaoRes;
  /** A lista de apostilas, que vem da página do servidor. */
  children?: ReactNode;
};

/**
 * Conteúdos: "Importar" à esquerda de "Nova apostila", o concurso no topo, a faixa da última importação e a
 * lista de apostilas; a importação dos .md e o acompanhamento completo ficam no modal (ADMIMP-01 a ADMIMP-03,
 * ADMIMP-05, ADMIMP-17).
 */
export function TelaConteudos({ concursos, concursoId, ultima, children }: PropsTela) {
  return (
    <div className="flex flex-col gap-6">
      <CabecalhoPagina
        titulo="Conteúdos"
        acoes={
          concursoId && (
            <div className="flex flex-wrap items-center gap-2">
              <ModalImportacao titulo="Importar apostilas">
                {(aoMudarEstado) => (
                  <TelaImportacao
                    key={concursoId}
                    chaveUltima={chaveDaUltimaImportacao('conteudos', concursoId)}
                    aoMudarEstado={aoMudarEstado}
                    acompanhamento={(aoTerminar) => (
                      <AcompanhamentoDeImportacao
                        concursoId={concursoId}
                        inicial={ultima}
                        aoTerminar={aoTerminar}
                        tipo="conteudos"
                        urlUltima={URL_ULTIMA}
                        rotulosContagens={ROTULOS}
                        unidadePacote="50 apostilas"
                      />
                    )}
                    importador={(aoIniciar, aoMudar) => (
                      <ImportadorApostilas concursos={concursos} concursoId={concursoId} aoIniciar={aoIniciar} aoMudarEstado={aoMudar} />
                    )}
                  />
                )}
              </ModalImportacao>
              <Link href={`${ROTA}/nova?concurso=${concursoId}`} className={classesBotao({ variante: 'primario' })}>
                <Plus aria-hidden strokeWidth={1.75} className="size-5" />
                Nova apostila
              </Link>
            </div>
          )
        }
      />
      <div className="max-w-sm">
        <SeletorConcurso key={concursoId} concursos={concursos} concursoId={concursoId} rotaPagina={ROTA} />
      </div>
      {concursoId && <FaixaUltimaImportacao tipo="conteudos" concursoId={concursoId} urlUltima={URL_ULTIMA} inicial={ultima} />}
      {children}
    </div>
  );
}
