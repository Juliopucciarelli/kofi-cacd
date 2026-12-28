'use client';

import type { UltimaImportacaoRes } from '@kofi/contracts';
import { BarraProgresso, Selo } from '@kofi/ui';
import { useEffect, useRef } from 'react';
import { STATUS, useUltimaImportacao } from './ultima-importacao';

/** Os rótulos de criados, alterados, mantidos e recusados, no gênero do que a importação grava. */
type RotulosContagens = readonly [criados: string, alterados: string, mantidos: string, recusados: string];

export type PropsAcompanhamento = {
  concursoId: string;
  inicial: UltimaImportacaoRes;
  /** Chamado quando a importação sai de "Em andamento". */
  aoTerminar?: () => void;
};

type PropsDoTipo = {
  /** A chave da consulta, por tipo de importação. */
  tipo: string;
  urlUltima: string;
  rotulosContagens: RotulosContagens;
  /** O que cabe em cada pacote, como "500 linhas" (padrão) ou "50 apostilas". */
  unidadePacote?: string;
};

/**
 * A última importação do concurso: status, data, quem confirmou, pacotes processados e, quando concluída,
 * as contagens (ARVORE-25, ARVORE-26, IMPQ-18, IMPQ-19). Quem recarrega a página ao fim é a faixa
 * (`FaixaUltimaImportacao`), sempre montada; aqui o fim só devolve o importador ao começo.
 */
export function AcompanhamentoDeImportacao({
  concursoId,
  inicial,
  aoTerminar,
  tipo,
  urlUltima,
  rotulosContagens,
  unidadePacote = '500 linhas',
}: PropsAcompanhamento & PropsDoTipo) {
  const importacao = useUltimaImportacao({ tipo, concursoId, urlUltima, inicial });

  const statusAnterior = useRef(importacao?.status);
  useEffect(() => {
    if (statusAnterior.current === 'em_andamento' && importacao?.status !== 'em_andamento') aoTerminar?.();
    statusAnterior.current = importacao?.status;
  }, [importacao?.status, aoTerminar]);

  return (
    <section aria-label="Última importação" className="flex flex-col gap-3 rounded-cartao border border-borda p-4">
      <h2 className="text-cartao font-semibold text-texto">Última importação</h2>
      {importacao === null ? (
        <p className="text-corpo text-texto-secundario">Nenhuma importação feita para este concurso.</p>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3 text-corpo text-texto">
            <Selo variante={STATUS[importacao.status].variante}>{STATUS[importacao.status].rotulo}</Selo>
            <span>
              Confirmada em {importacao.criadaEm}
              {importacao.adminNome ? ` por ${importacao.adminNome}` : ''}
            </span>
          </div>
          {importacao.status === 'em_andamento' && (
            <div className="flex flex-col gap-2">
              <BarraProgresso rotulo="Pacotes processados" valor={importacao.pacotesProcessados} maximo={importacao.pacotesTotal} />
              <p className="text-meta text-texto-secundario">
                {importacao.pacotesProcessados} de {importacao.pacotesTotal} pacotes de {unidadePacote} processados
              </p>
            </div>
          )}
          {importacao.status === 'concluida' && (
            <dl className="grid grid-cols-4 gap-4">
              {[importacao.contagens.criados, importacao.contagens.alterados, importacao.contagens.mantidos, importacao.contagens.recusados].map((total, i) => (
                <div key={rotulosContagens[i]} className="flex flex-col gap-1">
                  <dt className="text-meta text-texto-secundario">{rotulosContagens[i]}</dt>
                  <dd className="text-cartao font-semibold text-texto">{total}</dd>
                </div>
              ))}
            </dl>
          )}
        </>
      )}
    </section>
  );
}
