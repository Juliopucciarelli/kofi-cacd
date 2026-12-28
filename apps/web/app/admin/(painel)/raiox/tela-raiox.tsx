'use client';

import type { UltimaImportacaoRes } from '@kofi/contracts';
import type { ReactNode } from 'react';
import { PaginaComImportacao } from '../_importacao/pagina-com-importacao';
import { TelaImportacao } from '../_importacao/tela-importacao';
import { AcompanhamentoImportacao, chaveUltimaImportacao } from './acompanhamento-importacao';
import { ImportadorRaioX } from './importador-raiox';

type PropsTela = {
  concursos: { valor: string; rotulo: string }[];
  concursoId: string;
  ultima: UltimaImportacaoRes;
  /** Os totais de frentes, itens e subtópicos, que vêm da página do servidor. */
  children?: ReactNode;
};

/**
 * Raio X: "Importar", o concurso no topo, a faixa da última importação e os totais; o importador do CSV e o
 * acompanhamento ficam no modal "Importar Raio X" (ADMIMP-08, ARVORE-25).
 */
export function TelaRaioX({ concursos, concursoId, ultima, children }: PropsTela) {
  return (
    <PaginaComImportacao
      titulo="Raio X"
      tituloModal="Importar Raio X"
      concursos={concursos}
      concursoId={concursoId}
      ultima={ultima}
      tipo="raiox"
      rotaPagina="/admin/raiox"
      urlUltima="/api/v1/admin/raiox/importacoes/ultima"
      importacao={(aoMudarEstado) => (
        <TelaImportacao
          chaveUltima={chaveUltimaImportacao(concursoId)}
          aoMudarEstado={aoMudarEstado}
          acompanhamento={(aoTerminar) => <AcompanhamentoImportacao concursoId={concursoId} inicial={ultima} aoTerminar={aoTerminar} />}
          importador={(aoIniciar, aoMudar) => <ImportadorRaioX concursos={concursos} concursoId={concursoId} aoIniciar={aoIniciar} aoMudarEstado={aoMudar} />}
        />
      )}
    >
      {children}
    </PaginaComImportacao>
  );
}
