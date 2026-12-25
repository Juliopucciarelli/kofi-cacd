import type { ReactNode } from 'react';
import { TabelaDados } from '@kofi/ui';

type Recusada = { linha: number; coluna: string; motivo: string };

const COLUNAS_RECUSADAS = [
  { id: 'linha', titulo: 'Linha', celula: (linha: Recusada) => linha.linha },
  { id: 'coluna', titulo: 'Coluna', celula: (linha: Recusada) => linha.coluna },
  { id: 'motivo', titulo: 'Motivo', celula: (linha: Recusada) => linha.motivo },
];

/** A prévia de uma importação: as contagens no topo, os detalhes de cada importador e as linhas recusadas (ARVORE-02, IMPQ-02). */
export function PainelPrevia({ contagens, recusadas, children }: { contagens: readonly (readonly [string, number])[]; recusadas: Recusada[]; children?: ReactNode }) {
  return (
    <div className="flex flex-col gap-6" aria-label="Prévia da importação" role="region">
      <h2 className="text-secao font-semibold text-texto">Prévia da importação</h2>
      <dl className="grid grid-cols-2 gap-4 sm:grid-cols-5">
        {contagens.map(([rotulo, total]) => (
          <div key={rotulo} className="flex flex-col gap-1">
            <dt className="text-meta text-texto-secundario">{rotulo}</dt>
            <dd className="text-cartao font-semibold text-texto">{total}</dd>
          </div>
        ))}
      </dl>
      {children}
      {recusadas.length > 0 && (
        <TabelaDados rotulo="Linhas recusadas" colunas={COLUNAS_RECUSADAS} linhas={recusadas} chaveDaLinha={(linha) => `${linha.linha}-${linha.coluna}`} />
      )}
    </div>
  );
}

/** Uma lista de totais com título dentro da prévia: por faixa, por tipo, por origem. */
export function GrupoDeTotais({ titulo, itens }: { titulo: string; itens: readonly { rotulo: string; total: number }[] }) {
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-cartao font-semibold text-texto">{titulo}</h3>
      <ul className="flex flex-wrap gap-4 text-corpo text-texto">
        {itens.map(({ rotulo, total }) => (
          <li key={rotulo}>
            {rotulo}: <span className="font-semibold">{total}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
