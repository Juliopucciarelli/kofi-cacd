'use client';

import { ProvedorFeedback, SincronizadorTema } from '@kofi/ui';
import type { ReactNode } from 'react';
import { ProvedorDados } from '../cliente/provedor-dados';

/** Provedores de cliente de toda página. */
export function Provedores({ children }: { children: ReactNode }) {
  return (
    <ProvedorDados>
      {children}
      <ProvedorFeedback />
      <SincronizadorTema />
    </ProvedorDados>
  );
}
