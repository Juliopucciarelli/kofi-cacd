'use client';

import { type ColumnDef, type RowData, tableFeatures, useTable } from '@tanstack/react-table';
import { type ReactNode, useMemo } from 'react';

const recursos = tableFeatures({});

export type ColunaTabela<T> = {
  id: string;
  titulo: string;
  celula: (linha: T) => ReactNode;
};

/** A seleção das linhas da página: a caixa do cabeçalho marca ou desmarca todas as recebidas (ARVORE-42, ARVORE-49). */
type SelecaoTabela<T> = {
  selecionados: ReadonlySet<string>;
  aoMudar: (selecionados: Set<string>) => void;
  /** Como a caixa da linha se chama: "Marcar <rótulo>". */
  rotuloDaLinha: (linha: T) => string;
};

type PropsTabela<T> = {
  /** Nome acessível da tabela. */
  rotulo: string;
  colunas: ColunaTabela<T>[];
  /** As linhas já vêm ordenadas do servidor. */
  linhas: T[];
  chaveDaLinha: (linha: T) => string;
  /** Sem linhas, uma linha única com este texto ocupa a tabela toda. */
  textoVazio?: string;
  /** Com ela, a primeira coluna tem as caixas de marcar. */
  selecao?: SelecaoTabela<T>;
};

const CLASSE_CAIXA = 'size-5 accent-primaria';

/** A caixa do cabeçalho: marcada com todas, em estado parcial com algumas. */
function CaixaDaPagina({ chaves, selecionados, aoMudar }: { chaves: string[] } & Pick<SelecaoTabela<unknown>, 'selecionados' | 'aoMudar'>) {
  const marcadas = chaves.filter((chave) => selecionados.has(chave)).length;
  return (
    <input
      type="checkbox"
      aria-label="Marcar todas da página"
      className={CLASSE_CAIXA}
      checked={chaves.length > 0 && marcadas === chaves.length}
      ref={(caixa) => {
        if (caixa) caixa.indeterminate = marcadas > 0 && marcadas < chaves.length;
      }}
      onChange={(evento) => aoMudar(evento.target.checked ? new Set(chaves) : new Set())}
    />
  );
}

/** Tabela do Admin sobre o TanStack Table. Ordenação, filtro e contagem ficam no servidor. */
export function TabelaDados<T extends RowData>({ rotulo, colunas, linhas, chaveDaLinha, textoVazio, selecao }: PropsTabela<T>) {
  const todas = useMemo<ColunaTabela<T>[]>(() => {
    if (!selecao) return colunas;
    const marcar = (chave: string, marcada: boolean) => {
      const novos = new Set(selecao.selecionados);
      if (marcada) novos.add(chave);
      else novos.delete(chave);
      selecao.aoMudar(novos);
    };
    const caixa: ColunaTabela<T> = {
      id: 'selecao',
      titulo: '',
      celula: (linha) => (
        <input
          type="checkbox"
          aria-label={`Marcar ${selecao.rotuloDaLinha(linha)}`}
          className={CLASSE_CAIXA}
          checked={selecao.selecionados.has(chaveDaLinha(linha))}
          onChange={(evento) => marcar(chaveDaLinha(linha), evento.target.checked)}
        />
      ),
    };
    return [caixa, ...colunas];
  }, [colunas, selecao, chaveDaLinha]);
  const definicoes = useMemo<ColumnDef<typeof recursos, T>[]>(
    () => todas.map((coluna) => ({ id: coluna.id, header: coluna.titulo, cell: ({ row }) => coluna.celula(row.original) })),
    [todas],
  );
  const tabela = useTable({ features: recursos, columns: definicoes, data: linhas, getRowId: chaveDaLinha });

  return (
    <div className="overflow-x-auto rounded-cartao border border-borda">
      <table aria-label={rotulo} className="w-full text-left text-corpo text-texto">
        <thead className="bg-fundo-sutil text-meta text-texto-secundario">
          {tabela.getHeaderGroups().map((grupo) => (
            <tr key={grupo.id}>
              {grupo.headers.map((cabecalho) => (
                <th key={cabecalho.id} scope="col" className="px-4 py-3 font-semibold">
                  {cabecalho.id === 'selecao' && selecao ? (
                    <CaixaDaPagina chaves={linhas.map(chaveDaLinha)} selecionados={selecao.selecionados} aoMudar={selecao.aoMudar} />
                  ) : (
                    <tabela.FlexRender header={cabecalho} />
                  )}
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody>
          {linhas.length === 0 && textoVazio && (
            <tr className="border-t border-borda">
              <td colSpan={todas.length} className="px-4 py-8 text-center text-texto-secundario">
                {textoVazio}
              </td>
            </tr>
          )}
          {tabela.getRowModel().rows.map((linha) => (
            <tr key={linha.id} className="border-t border-borda">
              {linha.getAllCells().map((celula) => (
                <td key={celula.id} className="px-4 py-3 align-middle">
                  <tabela.FlexRender cell={celula} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
