'use client';

import { ProvedorFeedback } from '@kofi/ui';
import type { ReactNode } from 'react';
import { ProvedorDados } from '../cliente/provedor-dados';

/** Provedores de cliente de toda página. */
export function Provedores({ children }: { children: ReactNode }) {
  return (
    <ProvedorDados>
      {children}
      <ProvedorFeedback />
    </ProvedorDados>
  );
}
