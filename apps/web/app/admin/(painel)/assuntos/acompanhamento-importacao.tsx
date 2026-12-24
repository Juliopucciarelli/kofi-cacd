'use client';

import { UltimaImportacaoArvoreRes } from '@kofi/contracts';
import { BarraProgresso, Selo } from '@kofi/ui';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { apiCliente } from '../../../../cliente/api-cliente';

/** Enquanto a importação está em andamento, a tela relê a última a cada 2 s (ARVORE-25). */
const INTERVALO_MS = 2000;

const STATUS = {
  em_andamento: { rotulo: 'Em andamento', variante: 'aviso' },
  concluida: { rotulo: 'Concluída', variante: 'sucesso' },
  falhou: { rotulo: 'Falhou', variante: 'perigo' },
} as const;

/** A chave da consulta da última importação do concurso, que a confirmação manda reler. */
export const chaveUltimaImportacao = (concursoId: string) => ['assuntos', 'importacao', 'ultima', concursoId] as const;

type PropsAcompanhamento = {
  concursoId: string;
  inicial: UltimaImportacaoArvoreRes;
  /** Chamado quando a importação sai de "Em andamento". */
  aoTerminar?: () => void;
};

/** A última importação do concurso: status, data, quem confirmou, pacotes processados e, quando concluída, as contagens (ARVORE-25, ARVORE-26). */
export function AcompanhamentoImportacao({ concursoId, inicial, aoTerminar }: PropsAcompanhamento) {
  const router = useRouter();
  const { data } = useQuery({
    queryKey: chaveUltimaImportacao(concursoId),
    queryFn: () => apiCliente(`/api/v1/admin/assuntos/importacoes/ultima?concursoId=${encodeURIComponent(concursoId)}`, { esquema: UltimaImportacaoArvoreRes }),
    initialData: inicial,
    refetchInterval: (consulta) => (consulta.state.data?.importacao?.status === 'em_andamento' ? INTERVALO_MS : false),
  });
  const importacao = data.importacao;

  // Quando a importação sai de "em andamento", os totais da árvore no servidor mudaram.
  const statusAnterior = useRef(importacao?.status);
  useEffect(() => {
    if (statusAnterior.current === 'em_andamento' && importacao?.status !== 'em_andamento') {
      router.refresh();
      aoTerminar?.();
    }
    statusAnterior.current = importacao?.status;
  }, [importacao?.status, router, aoTerminar]);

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
                {importacao.pacotesProcessados} de {importacao.pacotesTotal} pacotes de 500 linhas processados
              </p>
            </div>
          )}
          {importacao.status === 'concluida' && (
            <dl className="grid grid-cols-4 gap-4">
              {(
                [
                  ['Criados', importacao.contagens.criados],
                  ['Alterados', importacao.contagens.alterados],
                  ['Mantidos', importacao.contagens.mantidos],
                  ['Recusados', importacao.contagens.recusados],
                ] as const
              ).map(([rotulo, total]) => (
                <div key={rotulo} className="flex flex-col gap-1">
                  <dt className="text-meta text-texto-secundario">{rotulo}</dt>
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
