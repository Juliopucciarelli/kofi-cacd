type PropsBarraProgresso = {
  /** Nome acessível da barra. */
  rotulo: string;
  valor: number;
  maximo: number;
};

/** Um avanço isolado, de 0 ao máximo (front-graficos-e-arvores.md). Sem máximo, a barra sai vazia. */
export function BarraProgresso({ rotulo, valor, maximo }: PropsBarraProgresso) {
  const percentual = maximo > 0 ? Math.min(100, Math.round((valor / maximo) * 100)) : 0;
  return (
    <div role="progressbar" aria-label={rotulo} aria-valuemin={0} aria-valuemax={maximo} aria-valuenow={valor} className="h-2 w-full overflow-hidden rounded-controle bg-fundo-destaque">
      <div className="h-full bg-primaria" style={{ width: `${percentual}%` }} />
    </div>
  );
}
