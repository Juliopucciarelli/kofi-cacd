'use client';

import { type ColumnDef, type RowData, tableFeatures, useTable } from '@tanstack/react-table';
import { type ReactNode, useMemo } from 'react';

const recursos = tableFeatures({});

export type ColunaTabela<T> = {
  id: string;
  titulo: string;
  celula: (linha: T) => ReactNode;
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
};

/** Tabela do Admin sobre o TanStack Table. Ordenação, filtro e contagem ficam no servidor. */
export function TabelaDados<T extends RowData>({ rotulo, colunas, linhas, chaveDaLinha, textoVazio }: PropsTabela<T>) {
  const definicoes = useMemo<ColumnDef<typeof recursos, T>[]>(
    () => colunas.map((coluna) => ({ id: coluna.id, header: coluna.titulo, cell: ({ row }) => coluna.celula(row.original) })),
    [colunas],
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
                  <tabela.FlexRender header={cabecalho} />
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody>
          {linhas.length === 0 && textoVazio && (
            <tr className="border-t border-borda">
              <td colSpan={colunas.length} className="px-4 py-8 text-center text-texto-secundario">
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
