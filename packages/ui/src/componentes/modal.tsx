'use client';

import { Dialog } from 'radix-ui';
import type { ReactNode } from 'react';
import { FecharDialogo } from '../primitivos/fechar-dialogo.js';

type PropsModal = {
  aberto: boolean;
  aoMudar: (aberto: boolean) => void;
  /** Título visível do modal, em h2. */
  titulo: string;
  /** Linha curta em maiúsculas acima do título (o passo de aceite do modal de destravamento). */
  sobretitulo?: string;
  /** `md` (560px, padrão) ou `lg` (720px, a importação do Admin). */
  tamanho?: 'md' | 'lg';
  children: ReactNode;
};

const LARGURA = { md: 'md:max-w-modal', lg: 'md:max-w-modal-lg' } as const;

/**
 * Modal (Radix Dialog), largura `md` de 560px ou `lg` de 720px e tela toda abaixo de `md`
 * (front-componentes-e-layout.md §5). Fecha por X, Esc e clique fora; prende o foco e o devolve a quem abriu.
 * O título fica fixo e o corpo rola quando passa da altura da tela.
 */
export function Modal({ aberto, aoMudar, titulo, sobretitulo, tamanho = 'md', children }: PropsModal) {
  return (
    <Dialog.Root open={aberto} onOpenChange={aoMudar}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-fundo-sobreposicao" />
        <Dialog.Content
          aria-describedby={undefined}
          className={`fixed z-50 flex flex-col gap-4 bg-fundo p-6 shadow-flutuante max-md:inset-0 md:top-1/2 md:left-1/2 md:max-h-11/12 md:w-full ${LARGURA[tamanho]} md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-cartao md:border md:border-borda`}
        >
          <div className="flex items-center justify-between gap-4">
            <div className="flex flex-col gap-1">
              {sobretitulo && <p className="text-meta font-semibold uppercase tracking-wider text-primaria">{sobretitulo}</p>}
              <Dialog.Title asChild>
                <h2 className="text-cartao font-semibold text-texto">{titulo}</h2>
              </Dialog.Title>
            </div>
            <FecharDialogo rotulo="Fechar" />
          </div>
          <div className="flex min-h-0 flex-col gap-4 overflow-y-auto">{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
