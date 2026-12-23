/** Esqueleto da lista de administradores, no formato da tabela, enquanto ela carrega. */
export default function CarregandoAdmins() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label="Carregando administradores">
      <div className="h-11 w-64 animate-pulse rounded-controle bg-fundo-destaque" />
      <div className="flex flex-col gap-px overflow-hidden rounded-cartao border border-borda">
        {[1, 2, 3, 4].map((linha) => (
          <div key={linha} className="h-14 animate-pulse bg-fundo-destaque" />
        ))}
      </div>
    </div>
  );
}
