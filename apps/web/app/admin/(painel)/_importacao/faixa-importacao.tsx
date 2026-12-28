'use client';

import { Selo } from '@kofi/ui';
import { useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { type OpcoesUltimaImportacao, STATUS, useUltimaImportacao } from './ultima-importacao';
/**
 * A faixa da página com o status e a data da última importação e, em andamento, os pacotes processados
 * (ADMIMP-03). Sempre montada, ela relê o andamento com o modal aberto ou fechado e, quando a importação sai
 * de "Em andamento", recarrega a página com o resultado (ADMIMP-06, ADMIMP-09). Sem importação, não aparece.
 */
export function FaixaUltimaImportacao(opcoes: OpcoesUltimaImportacao) {
  const router = useRouter();
  const importacao = useUltimaImportacao(opcoes);

  const statusAnterior = useRef(importacao?.status);
  useEffect(() => {
    if (statusAnterior.current === 'em_andamento' && importacao?.status !== 'em_andamento') router.refresh();
    statusAnterior.current = importacao?.status;
  }, [importacao?.status, router]);

  if (importacao === null) return null;
  return (
    <section aria-label="Situação da importação" className="flex flex-wrap items-center gap-3 rounded-cartao border border-borda px-4 py-3 text-corpo text-texto">
      <Selo variante={STATUS[importacao.status].variante}>{STATUS[importacao.status].rotulo}</Selo>
      <span>Última importação em {importacao.criadaEm}</span>
      {importacao.status === 'em_andamento' && (
        <span className="text-texto-secundario">
          {importacao.pacotesProcessados} de {importacao.pacotesTotal} pacotes processados
        </span>
      )}
    </section>
  );
}
