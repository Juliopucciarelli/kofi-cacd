'use client';

import { Tooltip } from 'radix-ui';
import type { ReactNode } from 'react';
import { cn } from '../utilitarios/cn.js';

/** Envolve a área que usa dicas; um por casca. */
export const ProvedorDica = Tooltip.Provider;

/** Dica curta no foco e no hover (Radix Tooltip). O filho é o elemento que recebe o foco. */
export function Dica({ texto, className, children }: { texto: string; className?: string; children: ReactNode }) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>{children}</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content side="right" sideOffset={8} className={cn('z-50 rounded-controle bg-fundo-marca px-2 py-1 text-meta text-texto-inverso', className)}>
          {texto}
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}
