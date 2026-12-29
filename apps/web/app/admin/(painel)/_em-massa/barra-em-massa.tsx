'use client';

import { Botao } from '@kofi/ui';

type PropsBarra = { selecionadas: number; aoMover: () => void; aoExcluir: () => void };

/** Com linhas marcadas, "N selecionadas" e as ações "Mover" e "Excluir" (ARVORE-42, ARVORE-49). */
export function BarraEmMassa({ selecionadas, aoMover, aoExcluir }: PropsBarra) {
  if (selecionadas === 0) return null;
  return (
    <div role="toolbar" aria-label="Ações em massa" className="flex items-center gap-3 rounded-cartao border border-borda bg-fundo-sutil px-4 py-2">
      <span className="flex-1 text-corpo font-semibold text-texto">{`${selecionadas} selecionadas`}</span>
      <Botao variante="secundario" onClick={aoMover}>
        Mover
      </Botao>
      <Botao variante="secundario" onClick={aoExcluir}>
        Excluir
      </Botao>
    </div>
  );
}
