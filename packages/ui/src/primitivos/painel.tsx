'use client';

import { X } from 'lucide-react';
import { Dialog } from 'radix-ui';
import type { ReactNode } from 'react';

type PropsPainel = {
  aberto: boolean;
  aoMudar: (aberto: boolean) => void;
  /** Nome do painel para o leitor de tela. */
  titulo: string;
  rotuloFechar: string;
  children: ReactNode;
};

/** Painel lateral modal (Radix Dialog): prende o foco, fecha com Esc e devolve o foco a quem abriu. */
export function Painel({ aberto, aoMudar, titulo, rotuloFechar, children }: PropsPainel) {
  return (
    <Dialog.Root open={aberto} onOpenChange={aoMudar}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-fundo-sobreposicao" />
        <Dialog.Content aria-describedby={undefined} className="fixed inset-y-0 left-0 z-50 flex w-72 flex-col gap-2 border-r border-borda bg-fundo p-3 shadow-flutuante">
          <div className="flex items-center justify-between">
            <Dialog.Title className="px-3 text-cartao font-semibold text-texto">{titulo}</Dialog.Title>
            <Dialog.Close aria-label={rotuloFechar} className="flex size-11 items-center justify-center rounded-controle text-texto-secundario hover:bg-fundo-hover">
              <X aria-hidden strokeWidth={1.75} className="size-5" />
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
