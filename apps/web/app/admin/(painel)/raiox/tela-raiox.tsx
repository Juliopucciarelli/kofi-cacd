'use client';

import type { UltimaImportacaoRaioXRes } from '@kofi/contracts';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { AcompanhamentoImportacao, chaveUltimaImportacao } from './acompanhamento-importacao';
import { ImportadorRaioX } from './importador-raiox';

type PropsTela = {
  concursos: { valor: string; rotulo: string }[];
  concursoId: string;
  ultima: UltimaImportacaoRaioXRes;
};

/**
 * O importador e o acompanhamento juntos: a confirmação manda reler a última importação na hora, e o fim
 * dela devolve o importador ao começo, sem o aviso de "em andamento" nem a prévia já gravada (ARVORE-25).
 */
export function TelaRaioX({ concursos, concursoId, ultima }: PropsTela) {
  const clienteDados = useQueryClient();
  const [rodada, setRodada] = useState(0);
  return (
    <>
      <AcompanhamentoImportacao concursoId={concursoId} inicial={ultima} aoTerminar={() => setRodada((atual) => atual + 1)} />
      <ImportadorRaioX
        key={rodada}
        concursos={concursos}
        concursoId={concursoId}
        aoIniciar={() => clienteDados.invalidateQueries({ queryKey: chaveUltimaImportacao(concursoId) })}
      />
    </>
  );
}
