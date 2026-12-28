'use client';

import type { UltimaImportacaoRes } from '@kofi/contracts';
import { AcompanhamentoDeImportacao } from '../_importacao/acompanhamento-importacao';
import { TelaImportacao } from '../_importacao/tela-importacao';
import { chaveDaUltimaImportacao } from '../_importacao/ultima-importacao';
import { ImportadorQuestoes } from './importador-questoes';

const ROTULOS = ['Criadas', 'Alteradas', 'Mantidas', 'Recusadas'] as const;

type PropsTela = {
  concursos: { valor: string; rotulo: string }[];
  concursoId: string;
  ultima: UltimaImportacaoRes;
};

/** O importador de questões e o acompanhamento da última importação de questões (IMPQ-04, IMPQ-18, IMPQ-19). */
export function TelaQuestoes({ concursos, concursoId, ultima }: PropsTela) {
  return (
    <TelaImportacao
      chaveUltima={chaveDaUltimaImportacao('questoes', concursoId)}
      acompanhamento={(aoTerminar) => (
        <AcompanhamentoDeImportacao
          concursoId={concursoId}
          inicial={ultima}
          aoTerminar={aoTerminar}
          tipo="questoes"
          urlUltima="/api/v1/admin/questoes/importacoes/ultima"
          rotulosContagens={ROTULOS}
        />
      )}
      importador={(aoIniciar) => <ImportadorQuestoes concursos={concursos} concursoId={concursoId} aoIniciar={aoIniciar} />}
    />
  );
}
