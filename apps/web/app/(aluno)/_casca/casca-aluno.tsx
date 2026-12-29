'use client';

import { CascaAplicacao, type UsuarioCasca } from '@kofi/ui';
import type { ReactNode } from 'react';
import { useSair } from '../../../cliente/use-sair';
import { visiveis } from '../../../navegacao/disponibilidade';
import { ITENS_ALUNO, RECURSOS_TOPO } from '../../../navegacao/itens';
import { BotaoUpgrade } from '../_destravamento/botao-upgrade';

/** A casca do aluno com só o que já está disponível; o "Upgrade" vem decidido pelo servidor (CHECKOUT-07, CHECKOUT-08). */
export function CascaAluno({ usuario, mostrarUpgrade = false, children }: { usuario: UsuarioCasca; mostrarUpgrade?: boolean; children: ReactNode }) {
  const aoSair = useSair();
  return (
    <CascaAplicacao
      variante="aluno"
      itens={visiveis(ITENS_ALUNO)}
      recursosTopo={visiveis(RECURSOS_TOPO)}
      usuario={usuario}
      aoSair={aoSair}
      acaoTopo={mostrarUpgrade ? <BotaoUpgrade /> : undefined}
    >
      {children}
    </CascaAplicacao>
  );
}
