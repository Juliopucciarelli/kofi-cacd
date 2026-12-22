'use client';

import { CascaAplicacao, type UsuarioCasca } from '@kofi/ui';
import type { ReactNode } from 'react';
import { useSair } from '../../../cliente/use-sair';
import { visiveis } from '../../../navegacao/disponibilidade';
import { ITENS_ALUNO, RECURSOS_TOPO } from '../../../navegacao/itens';

/** A casca do aluno com só o que já está disponível. */
export function CascaAluno({ usuario, children }: { usuario: UsuarioCasca; children: ReactNode }) {
  const aoSair = useSair();
  return (
    <CascaAplicacao variante="aluno" itens={visiveis(ITENS_ALUNO)} recursosTopo={visiveis(RECURSOS_TOPO)} usuario={usuario} aoSair={aoSair}>
      {children}
    </CascaAplicacao>
  );
}
