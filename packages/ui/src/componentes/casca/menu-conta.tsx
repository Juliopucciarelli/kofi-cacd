'use client';

import { CircleUser, LogOut } from 'lucide-react';
import { ConteudoMenu, GatilhoMenu, ItemMenu, MenuSuspenso, RotuloMenu, SeparadorMenu } from '../../primitivos/menu-suspenso.js';

export type UsuarioCasca = { nome: string | null; email: string };

/** O nome do usuário, ou o e-mail quando o nome está vazio (CASCA-12). */
function nomeExibido({ nome, email }: UsuarioCasca): string {
  return nome?.trim() || email;
}

/** Botão "Menu da conta" com o nome do usuário e o item "Sair" (CASCA-11, CASCA-12). */
export function MenuConta({ usuario, aoSair }: { usuario: UsuarioCasca; aoSair: () => Promise<void> }) {
  const nome = nomeExibido(usuario);
  return (
    <MenuSuspenso>
      <GatilhoMenu
        aria-label="Menu da conta"
        className="flex min-h-11 items-center gap-2 rounded-controle px-3 text-corpo text-texto-secundario hover:bg-fundo-hover max-md:min-w-11 max-md:px-0 max-md:justify-center"
      >
        <CircleUser aria-hidden strokeWidth={1.75} className="size-5 shrink-0" />
        <span data-nome-usuario className="max-w-48 truncate max-md:sr-only">
          {nome}
        </span>
      </GatilhoMenu>
      <ConteudoMenu>
        <RotuloMenu>{nome}</RotuloMenu>
        <SeparadorMenu />
        <ItemMenu onSelect={() => void aoSair()}>
          <LogOut aria-hidden strokeWidth={1.75} className="size-5 text-texto-secundario" />
          Sair
        </ItemMenu>
      </ConteudoMenu>
    </MenuSuspenso>
  );
}
