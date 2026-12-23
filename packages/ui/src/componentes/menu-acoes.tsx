'use client';

import { Ellipsis } from 'lucide-react';
import { ConteudoMenu, GatilhoMenu, ItemMenu, MenuSuspenso } from '../primitivos/menu-suspenso.js';

type AcaoMenu = { rotulo: string; aoEscolher: () => void };

/** Botão "⋯" com as ações de uma linha (front-componentes-e-layout.md §3). */
export function MenuAcoes({ rotulo, acoes }: { rotulo: string; acoes: AcaoMenu[] }) {
  return (
    <MenuSuspenso>
      <GatilhoMenu
        aria-label={rotulo}
        className="flex size-11 items-center justify-center rounded-controle text-texto-secundario hover:bg-fundo-hover focus-visible:outline-2 focus-visible:outline-primaria"
      >
        <Ellipsis aria-hidden strokeWidth={1.75} className="size-5" />
      </GatilhoMenu>
      <ConteudoMenu>
        {acoes.map((acao) => (
          <ItemMenu key={acao.rotulo} onSelect={acao.aoEscolher}>
            {acao.rotulo}
          </ItemMenu>
        ))}
      </ConteudoMenu>
    </MenuSuspenso>
  );
}
