'use client';

import { useQueryClient } from '@tanstack/react-query';
import { Fragment, type ReactNode, useState } from 'react';

type PropsTela = {
  /** A chave da consulta da última importação, que a confirmação manda reler. */
  chaveUltima: readonly unknown[];
  acompanhamento: (aoTerminar: () => void) => ReactNode;
  importador: (aoIniciar: () => void) => ReactNode;
};

/**
 * O importador e o acompanhamento juntos: a confirmação manda reler a última importação na hora, e o fim
 * dela devolve o importador ao começo, sem o aviso de "em andamento" nem a prévia já gravada (ARVORE-25,
 * IMPQ-18).
 */
export function TelaImportacao({ chaveUltima, acompanhamento, importador }: PropsTela) {
  const clienteDados = useQueryClient();
  const [rodada, setRodada] = useState(0);
  return (
    <>
      {acompanhamento(() => setRodada((atual) => atual + 1))}
      <Fragment key={rodada}>{importador(() => clienteDados.invalidateQueries({ queryKey: chaveUltima }))}</Fragment>
    </>
  );
}
