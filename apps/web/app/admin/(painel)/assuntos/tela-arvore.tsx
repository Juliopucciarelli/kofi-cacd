'use client';

import type { UltimaImportacaoArvoreRes } from '@kofi/contracts';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { AcompanhamentoImportacao, chaveUltimaImportacao } from './acompanhamento-importacao';
import { ImportadorArvore } from './importador-arvore';

type PropsTela = {
  concursos: { valor: string; rotulo: string }[];
  concursoId: string;
  ultima: UltimaImportacaoArvoreRes;
};

/**
 * O importador e o acompanhamento juntos: a confirmação manda reler a última importação na hora, e o fim
 * dela devolve o importador ao começo, sem o aviso de "em andamento" nem a prévia já gravada (ARVORE-25).
 */
export function TelaArvore({ concursos, concursoId, ultima }: PropsTela) {
  const clienteDados = useQueryClient();
  const [rodada, setRodada] = useState(0);
  return (
    <>
      <AcompanhamentoImportacao concursoId={concursoId} inicial={ultima} aoTerminar={() => setRodada((atual) => atual + 1)} />
      <ImportadorArvore
        key={rodada}
        concursos={concursos}
        concursoId={concursoId}
        aoIniciar={() => clienteDados.invalidateQueries({ queryKey: chaveUltimaImportacao(concursoId) })}
      />
    </>
  );
}
