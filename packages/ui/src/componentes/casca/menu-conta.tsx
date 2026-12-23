'use client';

import { CircleUser, LogOut } from 'lucide-react';
import { ConteudoMenu, GatilhoMenu, GrupoOpcoesMenu, ItemMenu, MenuSuspenso, OpcaoMenu, RotuloMenu, SeparadorMenu } from '../../primitivos/menu-suspenso.js';
import { lerPreferencia, type PreferenciaTema } from '../../tema/tema.js';
import { useTema } from '../../tema/use-tema.js';

export type UsuarioCasca = { nome: string | null; email: string };

const OPCOES_TEMA: { valor: PreferenciaTema; rotulo: string }[] = [
  { valor: 'claro', rotulo: 'Claro' },
  { valor: 'escuro', rotulo: 'Escuro' },
  { valor: 'sistema', rotulo: 'Sistema' },
];

/** O nome do usuário, ou o e-mail quando o nome está vazio (CASCA-12). */
function nomeExibido({ nome, email }: UsuarioCasca): string {
  return nome?.trim() || email;
}

/** Botão "Menu da conta" com o nome do usuário, a escolha de tema e o item "Sair" (CASCA-11, CASCA-12, CASCA-48). */
export function MenuConta({ usuario, aoSair }: { usuario: UsuarioCasca; aoSair: () => Promise<void> }) {
  const nome = nomeExibido(usuario);
  const tema = useTema();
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
        <RotuloMenu>Tema</RotuloMenu>
        <GrupoOpcoesMenu aria-label="Tema" value={tema.preferencia} onValueChange={(valor) => tema.escolher(lerPreferencia(valor))}>
          {OPCOES_TEMA.map(({ valor, rotulo }) => (
            <OpcaoMenu key={valor} value={valor}>
              {rotulo}
            </OpcaoMenu>
          ))}
        </GrupoOpcoesMenu>
        <SeparadorMenu />
        <ItemMenu onSelect={() => void aoSair()}>
          <LogOut aria-hidden strokeWidth={1.75} className="size-5 text-texto-secundario" />
          Sair
        </ItemMenu>
      </ConteudoMenu>
    </MenuSuspenso>
  );
}
