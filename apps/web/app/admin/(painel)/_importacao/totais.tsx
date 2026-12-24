const COLUNAS = { 2: 'grid-cols-2', 3: 'grid-cols-3' } as const;

type Total = readonly [rotulo: string, total: number];

/** Os totais do concurso escolhido, um por coluna, no topo da página de importação (ARVORE-01, IMPQ-01). */
export function Totais({ itens }: { itens: readonly [Total, Total] | readonly [Total, Total, Total] }) {
  return (
    <dl className={`grid ${COLUNAS[itens.length]} gap-4 rounded-cartao border border-borda p-4`}>
      {itens.map(([rotulo, total]) => (
        <div key={rotulo} className="flex flex-col gap-1">
          <dt className="text-meta text-texto-secundario">{rotulo}</dt>
          <dd className="text-secao font-semibold text-texto">{total}</dd>
        </div>
      ))}
    </dl>
  );
}
