import type { ReactNode } from 'react';

/** Título da página (h1) com as ações à direita (front-componentes-e-layout.md §3). */
export function CabecalhoPagina({ titulo, acoes }: { titulo: string; acoes?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <h1 className="text-secao font-semibold text-texto">{titulo}</h1>
      {acoes && <div className="flex items-center gap-2">{acoes}</div>}
    </div>
  );
}
