'use client';

import { Aviso, CascaAplicacao, type UsuarioCasca } from '@kofi/ui';
import type { ReactNode } from 'react';
import { useSair } from '../../../../cliente/use-sair';
import { visiveis } from '../../../../navegacao/disponibilidade';
import { ITENS_ADMIN, RECURSOS_TOPO } from '../../../../navegacao/itens';

/** A casca do Admin: o menu dele, nunca o do aluno, e o aviso de tela pequena abaixo de 1280px (CASCA-16, CASCA-17). */
export function CascaAdmin({ usuario, children }: { usuario: UsuarioCasca; children: ReactNode }) {
  // O admin sai para o login do Admin (ADMAUTH-11).
  const aoSair = useSair('/admin/entrar');
  const avisoTelaPequena = (
    <div className="hidden max-xl:block">
      <Aviso tipo="informacao" titulo="Tela pequena para o Admin">
        O painel administrativo foi feito para telas a partir de 1280px.
      </Aviso>
    </div>
  );
  return (
    <CascaAplicacao
      variante="admin"
      itens={visiveis(ITENS_ADMIN)}
      recursosTopo={visiveis(RECURSOS_TOPO)}
      usuario={usuario}
      aoSair={aoSair}
      avisoTopo={avisoTelaPequena}
    >
      {children}
    </CascaAplicacao>
  );
}
