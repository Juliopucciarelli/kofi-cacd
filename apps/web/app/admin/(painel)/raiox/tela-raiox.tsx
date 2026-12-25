'use client';

import type { UltimaImportacaoRes } from '@kofi/contracts';
import { TelaImportacao } from '../_importacao/tela-importacao';
import { AcompanhamentoImportacao, chaveUltimaImportacao } from './acompanhamento-importacao';
import { ImportadorRaioX } from './importador-raiox';

type PropsTela = {
  concursos: { valor: string; rotulo: string }[];
  concursoId: string;
  ultima: UltimaImportacaoRes;
};

/** O importador e o acompanhamento do Raio X (ARVORE-25). */
export function TelaRaioX({ concursos, concursoId, ultima }: PropsTela) {
  return (
    <TelaImportacao
      chaveUltima={chaveUltimaImportacao(concursoId)}
      acompanhamento={(aoTerminar) => <AcompanhamentoImportacao concursoId={concursoId} inicial={ultima} aoTerminar={aoTerminar} />}
      importador={(aoIniciar) => <ImportadorRaioX concursos={concursos} concursoId={concursoId} aoIniciar={aoIniciar} />}
    />
  );
}
