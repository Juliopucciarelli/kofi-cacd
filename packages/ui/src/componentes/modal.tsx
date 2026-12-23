'use client';

import { Dialog } from 'radix-ui';
import type { ReactNode } from 'react';
import { FecharDialogo } from '../primitivos/fechar-dialogo.js';

type PropsModal = {
  aberto: boolean;
  aoMudar: (aberto: boolean) => void;
  /** Título visível do modal, em h2. */
  titulo: string;
  children: ReactNode;
};

/**
 * Modal para tarefa curta (Radix Dialog), largura `md` de 560px e tela toda abaixo de `md`
 * (front-componentes-e-layout.md §5). Fecha por X, Esc e clique fora; prende o foco e o devolve a quem abriu.
 */
export function Modal({ aberto, aoMudar, titulo, children }: PropsModal) {
  return (
    <Dialog.Root open={aberto} onOpenChange={aoMudar}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-fundo-sobreposicao" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed z-50 flex flex-col gap-4 bg-fundo p-6 shadow-flutuante max-md:inset-0 md:top-1/2 md:left-1/2 md:w-full md:max-w-modal md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-cartao md:border md:border-borda"
        >
          <div className="flex items-center justify-between gap-4">
            <Dialog.Title asChild>
              <h2 className="text-cartao font-semibold text-texto">{titulo}</h2>
            </Dialog.Title>
            <FecharDialogo rotulo="Fechar" />
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
