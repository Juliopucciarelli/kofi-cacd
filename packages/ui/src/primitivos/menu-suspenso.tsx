'use client';

import { Check } from 'lucide-react';
import { DropdownMenu } from 'radix-ui';
import type { ComponentProps } from 'react';
import { cn } from '../utilitarios/cn.js';

/** Menu suspenso acessível (Radix DropdownMenu) com os tokens do Kofi. */
export const MenuSuspenso = DropdownMenu.Root;
export const GatilhoMenu = DropdownMenu.Trigger;

export function ConteudoMenu({ className, ...resto }: ComponentProps<typeof DropdownMenu.Content>) {
  return (
    <DropdownMenu.Portal>
      <DropdownMenu.Content
        align="end"
        sideOffset={8}
        className={cn('z-50 min-w-56 rounded-cartao border border-borda bg-fundo p-1 shadow-flutuante', className)}
        {...resto}
      />
    </DropdownMenu.Portal>
  );
}

export function RotuloMenu({ className, ...resto }: ComponentProps<typeof DropdownMenu.Label>) {
  return <DropdownMenu.Label className={cn('px-3 py-2 text-meta text-texto-apagado', className)} {...resto} />;
}

export function ItemMenu({ className, ...resto }: ComponentProps<typeof DropdownMenu.Item>) {
  return (
    <DropdownMenu.Item
      className={cn('flex min-h-11 cursor-pointer items-center gap-3 rounded-controle px-3 text-corpo text-texto outline-none data-highlighted:bg-fundo-hover', className)}
      {...resto}
    />
  );
}

export const GrupoOpcoesMenu = DropdownMenu.RadioGroup;

/** Opção de escolha única, com o sinal de marcada à esquerda. */
export function OpcaoMenu({ className, children, ...resto }: ComponentProps<typeof DropdownMenu.RadioItem>) {
  return (
    <DropdownMenu.RadioItem
      className={cn('flex min-h-11 cursor-pointer items-center gap-3 rounded-controle px-3 text-corpo text-texto outline-none data-highlighted:bg-fundo-hover', className)}
      {...resto}
    >
      <span className="flex size-5 items-center justify-center">
        <DropdownMenu.ItemIndicator>
          <Check aria-hidden strokeWidth={1.75} className="size-4 text-primaria" />
        </DropdownMenu.ItemIndicator>
      </span>
      {children}
    </DropdownMenu.RadioItem>
  );
}

export function SeparadorMenu() {
  return <DropdownMenu.Separator className="my-1 h-px bg-borda" />;
}
