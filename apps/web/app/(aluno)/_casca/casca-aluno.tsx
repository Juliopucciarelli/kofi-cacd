'use client';

import { CascaAplicacao, chaveDoErro, useFeedback, type UsuarioCasca } from '@kofi/ui';
import type { ReactNode } from 'react';
import { sair } from '../../../cliente/sessao';
import { visiveis } from '../../../navegacao/disponibilidade';
import { ITENS_ALUNO, RECURSOS_TOPO } from '../../../navegacao/itens';

/** A casca do aluno com só o que já está disponível. */
export function CascaAluno({ usuario, children }: { usuario: UsuarioCasca; children: ReactNode }) {
  const feedback = useFeedback();
  async function aoSair() {
    // Se o sign-out falhar, o aluno fica na página e vê o erro do catálogo.
    try {
      await sair();
    } catch (erro) {
      feedback.erro(chaveDoErro(erro));
    }
  }
  return (
    <CascaAplicacao itens={visiveis(ITENS_ALUNO)} recursosTopo={visiveis(RECURSOS_TOPO)} usuario={usuario} aoSair={aoSair}>
      {children}
    </CascaAplicacao>
  );
}
