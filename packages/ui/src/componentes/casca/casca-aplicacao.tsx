'use client';

import { CircleUser, type LucideIcon } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { cn } from '../../utilitarios/cn.js';
import { Selo } from '../selo.js';

export type ItemNavegacao = { chave: string; rotulo: string; rota: string; icone: LucideIcon; gratis?: boolean };
export type RecursoTopo = { chave: string; rotulo: string; icone: LucideIcon };

/** Chave do item cuja rota é o caminho ou está acima dele; a rota mais longa vence. */
export function itemAtivo(caminho: string, itens: readonly ItemNavegacao[]): string | undefined {
  return itens
    .filter((item) => caminho === item.rota || caminho.startsWith(`${item.rota}/`))
    .sort((a, b) => b.rota.length - a.rota.length)[0]?.chave;
}

type PropsCasca = {
  itens: readonly ItemNavegacao[];
  recursosTopo: readonly RecursoTopo[];
  children: ReactNode;
};

/** Moldura das páginas logadas: barra superior, menu lateral e conteúdo (front-componentes-e-layout.md §9). */
export function CascaAplicacao({ itens, recursosTopo, children }: PropsCasca) {
  const ativo = itemAtivo(usePathname(), itens);
  return (
    <div className="min-h-screen bg-fundo">
      <header className="flex h-16 items-center gap-2 border-b border-borda px-6">
        {/* Logo horizontal do Manual da Marca v1.0: 32px de altura na barra de 64px, arquivo em apps/web/public. */}
        <Link href="/inicio" className="flex items-center">
          <Image src="/marca/kofi-concursos-horizontal.png" alt="Kofi Concursos" width={436} height={104} priority className="h-8 w-auto" />
        </Link>
        <div className="flex-1" />
        {recursosTopo.map(({ chave, rotulo, icone: Icone }) => (
          <button key={chave} type="button" aria-label={rotulo} className="flex size-11 items-center justify-center rounded-controle text-texto-secundario hover:bg-fundo-hover">
            <Icone aria-hidden strokeWidth={1.75} className="size-5" />
          </button>
        ))}
        <button type="button" aria-label="Menu da conta" className="flex size-11 items-center justify-center rounded-controle text-texto-secundario hover:bg-fundo-hover">
          <CircleUser aria-hidden strokeWidth={1.75} className="size-5" />
        </button>
      </header>
      <div className="flex">
        <nav aria-label="Menu principal" className="w-60 shrink-0 border-r border-borda p-3 max-lg:w-16 max-md:hidden">
          <ul className="flex flex-col gap-1">
            {itens.map(({ chave, rotulo, rota, icone: Icone, gratis }) => (
              <li key={chave}>
                <Link
                  href={rota}
                  aria-current={chave === ativo ? 'page' : undefined}
                  className={cn(
                    'flex min-h-11 items-center gap-3 rounded-controle px-3 text-corpo text-texto-secundario hover:bg-fundo-hover',
                    chave === ativo && 'bg-primaria-suave font-semibold text-primaria',
                  )}
                >
                  <Icone aria-hidden strokeWidth={1.75} className="size-5 shrink-0" />
                  <span className="max-lg:sr-only">{rotulo}</span>
                  {gratis && (
                    <span className="ml-auto max-lg:hidden">
                      <Selo variante="gratis">Grátis</Selo>
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <main id="conteudo" tabIndex={-1} className="mx-auto w-full max-w-conteudo px-6 py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
