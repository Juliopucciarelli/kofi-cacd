'use client';

import { CascaAplicacao } from '@kofi/ui';
import type { ReactNode } from 'react';
import { visiveis } from '../../../navegacao/disponibilidade';
import { ITENS_ALUNO, RECURSOS_TOPO } from '../../../navegacao/itens';

/** A casca do aluno com só o que já está disponível. */
export function CascaAluno({ children }: { children: ReactNode }) {
  return (
    <CascaAplicacao itens={visiveis(ITENS_ALUNO)} recursosTopo={visiveis(RECURSOS_TOPO)}>
      {children}
    </CascaAplicacao>
  );
}
