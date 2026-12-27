'use client';

import type { UltimaImportacaoRes } from '@kofi/contracts';
import { AcompanhamentoDeImportacao, chaveDaUltimaImportacao } from '../_importacao/acompanhamento-importacao';
import { TelaImportacao } from '../_importacao/tela-importacao';
import { ImportadorApostilas } from './importador-apostilas';

const ROTULOS = ['Criadas', 'Alteradas', 'Mantidas', 'Recusadas'] as const;

type PropsTela = {
  concursos: { valor: string; rotulo: string }[];
  concursoId: string;
  ultima: UltimaImportacaoRes;
};

/** O importador de apostilas e o acompanhamento da última importação de apostilas (CONTEUDO-08, CONTEUDO-15). */
export function TelaConteudos({ concursos, concursoId, ultima }: PropsTela) {
  return (
    <TelaImportacao
      chaveUltima={chaveDaUltimaImportacao('conteudos', concursoId)}
      acompanhamento={(aoTerminar) => (
        <AcompanhamentoDeImportacao
          concursoId={concursoId}
          inicial={ultima}
          aoTerminar={aoTerminar}
          tipo="conteudos"
          urlUltima="/api/v1/admin/conteudos/importacoes/ultima"
          rotulosContagens={ROTULOS}
          unidadePacote="50 apostilas"
        />
      )}
      importador={(aoIniciar) => <ImportadorApostilas concursos={concursos} concursoId={concursoId} aoIniciar={aoIniciar} />}
    />
  );
}
