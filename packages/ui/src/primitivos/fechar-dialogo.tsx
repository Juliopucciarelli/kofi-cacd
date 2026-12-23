'use client';

import { X } from 'lucide-react';
import { Dialog } from 'radix-ui';

/** Botão X de um Radix Dialog (modal e painel), com área de toque de 44px. */
export function FecharDialogo({ rotulo }: { rotulo: string }) {
  return (
    <Dialog.Close aria-label={rotulo} className="flex size-11 items-center justify-center rounded-controle text-texto-secundario hover:bg-fundo-hover">
      <X aria-hidden strokeWidth={1.75} className="size-5" />
    </Dialog.Close>
  );
}
