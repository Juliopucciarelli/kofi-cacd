'use client';

import type { UltimaImportacaoRes } from '@kofi/contracts';
import { classesBotao } from '@kofi/ui';
import { Plus } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { AcompanhamentoDeImportacao } from '../_importacao/acompanhamento-importacao';
import { PaginaComImportacao } from '../_importacao/pagina-com-importacao';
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
    <PaginaComImportacao
      titulo="Conteúdos"
      tituloModal="Importar apostilas"
      concursos={concursos}
      concursoId={concursoId}
      ultima={ultima}
      tipo="conteudos"
      rotaPagina={ROTA}
      urlUltima={URL_ULTIMA}
      acaoPrincipal={
        <Link href={`${ROTA}/nova?concurso=${concursoId}`} className={classesBotao({ variante: 'primario' })}>
          <Plus aria-hidden strokeWidth={1.75} className="size-5" />
          Nova apostila
        </Link>
      }
      importacao={(aoMudarEstado) => (
        <TelaImportacao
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
    >
      {children}
    </PaginaComImportacao>
  );
}
