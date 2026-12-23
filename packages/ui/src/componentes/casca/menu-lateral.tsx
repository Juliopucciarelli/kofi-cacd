'use client';

import type { LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { Dica } from '../../primitivos/dica.js';
import { cn } from '../../utilitarios/cn.js';
import { Selo } from '../selo.js';

export type ItemNavegacao = { chave: string; rotulo: string; rota: string; icone: LucideIcon; gratis?: boolean };

/** Chave do item cuja rota é o caminho ou está acima dele; a rota mais longa vence. */
export function itemAtivo(caminho: string, itens: readonly ItemNavegacao[]): string | undefined {
  return itens
    .filter((item) => caminho === item.rota || caminho.startsWith(`${item.rota}/`))
    .sort((a, b) => b.rota.length - a.rota.length)[0]?.chave;
}

type PropsLista = {
  itens: readonly ItemNavegacao[];
  ativo: string | undefined;
  /** Na barra lateral: entre 768 e 1023px só o ícone, com o rótulo na dica. No painel, sempre o rótulo. */
  lateral: boolean;
  aoEscolher?: () => void;
};

/** Os itens do menu principal, na barra lateral ou no painel do celular. */
export function ListaItens({ itens, ativo, lateral, aoEscolher }: PropsLista) {
  return (
    <ul className="flex flex-col gap-1">
      {itens.map(({ chave, rotulo, rota, icone: Icone, gratis }) => {
        const link = (
          <Link
            href={rota}
            onClick={aoEscolher}
            aria-current={chave === ativo ? 'page' : undefined}
            className={cn(
              'flex min-h-11 items-center gap-3 rounded-controle px-3 text-corpo text-texto-secundario hover:bg-fundo-hover',
              chave === ativo && 'bg-primaria-suave font-semibold text-primaria',
            )}
          >
            <Icone aria-hidden strokeWidth={1.75} className="size-5 shrink-0" />
            <span className={cn(lateral && 'max-lg:sr-only')}>{rotulo}</span>
            {gratis && (
              <span className={cn('ml-auto', lateral && 'max-lg:hidden')}>
                <Selo variante="gratis">Grátis</Selo>
              </span>
            )}
          </Link>
        );
        return (
          <li key={chave}>
            {lateral ? (
              <Dica texto={rotulo} className="lg:hidden">
                {link}
              </Dica>
            ) : (
              link
            )}
          </li>
        );
      })}
    </ul>
  );
}
