/** Esqueleto de uma página de tabela do Admin (cabeçalho e linhas) enquanto ela carrega. */
export function EsqueletoTabela({ rotulo }: { rotulo: string }) {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label={rotulo}>
      <div className="h-11 w-64 animate-pulse rounded-controle bg-fundo-destaque" />
      <div className="flex flex-col gap-px overflow-hidden rounded-cartao border border-borda">
        {[1, 2, 3, 4].map((linha) => (
          <div key={linha} className="h-14 animate-pulse bg-fundo-destaque" />
        ))}
      </div>
    </div>
  );
}
