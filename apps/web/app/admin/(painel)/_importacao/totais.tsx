type Total = readonly [rotulo: string, total: number];

/** Os três totais do concurso escolhido, um por coluna, no topo da página de importação (ARVORE-01, IMPQ-01). */
export function Totais({ itens }: { itens: readonly [Total, Total, Total] }) {
  return (
    <dl className="grid grid-cols-3 gap-4 rounded-cartao border border-borda p-4">
      {itens.map(([rotulo, total]) => (
        <div key={rotulo} className="flex flex-col gap-1">
          <dt className="text-meta text-texto-secundario">{rotulo}</dt>
          <dd className="text-secao font-semibold text-texto">{total}</dd>
        </div>
      ))}
    </dl>
  );
}
