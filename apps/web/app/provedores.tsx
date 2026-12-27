'use client';

import { ProvedorFeedback, SincronizadorTema } from '@kofi/ui';
import { NuqsAdapter } from 'nuqs/adapters/next/app';
import type { ReactNode } from 'react';
import { ProvedorDados } from '../cliente/provedor-dados';

/** Provedores de cliente de toda página. O `nuqs` guarda busca, filtros e página na URL. */
export function Provedores({ children }: { children: ReactNode }) {
  return (
    <NuqsAdapter>
      <ProvedorDados>
        {children}
        <ProvedorFeedback />
        <SincronizadorTema />
      </ProvedorDados>
    </NuqsAdapter>
  );
}
