'use client';

import type { UltimaImportacaoArvoreRes } from '@kofi/contracts';
import { useQueryClient } from '@tanstack/react-query';
import { AcompanhamentoImportacao, chaveUltimaImportacao } from './acompanhamento-importacao';
import { ImportadorArvore } from './importador-arvore';

type PropsTela = {
  concursos: { valor: string; rotulo: string }[];
  concursoId: string;
  ultima: UltimaImportacaoArvoreRes;
};

/** O importador e o acompanhamento juntos: a confirmação manda reler a última importação na hora (ARVORE-25). */
export function TelaArvore({ concursos, concursoId, ultima }: PropsTela) {
  const clienteDados = useQueryClient();
  return (
    <>
      <AcompanhamentoImportacao concursoId={concursoId} inicial={ultima} />
      <ImportadorArvore
        concursos={concursos}
        concursoId={concursoId}
        aoIniciar={() => clienteDados.invalidateQueries({ queryKey: chaveUltimaImportacao(concursoId) })}
      />
    </>
  );
}
