'use client';

import { Dialog } from 'radix-ui';
import type { ReactNode } from 'react';
import { FecharDialogo } from './fechar-dialogo.js';

type PropsPainel = {
  aberto: boolean;
  aoMudar: (aberto: boolean) => void;
  /** Nome do painel para o leitor de tela. */
  titulo: string;
  rotuloFechar: string;
  /** Esquerda: o menu da casca. Direita: detalhes de um registro, na largura do modal. */
  lado?: 'esquerda' | 'direita';
  children: ReactNode;
};

const LADOS = {
  esquerda: 'left-0 w-72 border-r',
  direita: 'right-0 w-full max-w-modal overflow-y-auto border-l',
} as const;

/** Painel lateral modal (Radix Dialog): prende o foco, fecha com Esc e devolve o foco a quem abriu. */
export function Painel({ aberto, aoMudar, titulo, rotuloFechar, lado = 'esquerda', children }: PropsPainel) {
  return (
    <Dialog.Root open={aberto} onOpenChange={aoMudar}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-fundo-sobreposicao" />
        <Dialog.Content aria-describedby={undefined} className={`fixed inset-y-0 z-50 flex flex-col gap-2 border-borda bg-fundo p-3 shadow-flutuante ${LADOS[lado]}`}>
          <div className="flex items-center justify-between">
            <Dialog.Title className="px-3 text-cartao font-semibold text-texto">{titulo}</Dialog.Title>
            <FecharDialogo rotulo={rotuloFechar} />
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
