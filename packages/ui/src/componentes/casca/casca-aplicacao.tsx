'use client';

import { Menu, type LucideIcon } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { type ReactNode, useState } from 'react';
import { ProvedorDica } from '../../primitivos/dica.js';
import { Painel } from '../../primitivos/painel.js';
import { ListaItens, type ItemNavegacao, itemAtivo } from './menu-lateral.js';
import { MenuConta, type UsuarioCasca } from './menu-conta.js';

export { itemAtivo, type ItemNavegacao } from './menu-lateral.js';
export type { UsuarioCasca } from './menu-conta.js';
export type RecursoTopo = { chave: string; rotulo: string; icone: LucideIcon };

type PropsCasca = {
  /** A página inicial da área, destino do logo. */
  variante: 'aluno' | 'admin';
  itens: readonly ItemNavegacao[];
  recursosTopo: readonly RecursoTopo[];
  usuario: UsuarioCasca;
  aoSair: () => Promise<void>;
  /** Aviso acima do conteúdo, sem escondê-lo (o de tela pequena do Admin, CASCA-16). */
  avisoTopo?: ReactNode;
  /** Ação no canto direito da barra superior, antes dos recursos e da conta (o "Upgrade" do aluno, CHECKOUT-07). */
  acaoTopo?: ReactNode;
  children: ReactNode;
};

const BOTAO_ICONE = 'flex size-11 items-center justify-center rounded-controle text-texto-secundario hover:bg-fundo-hover';

/** Moldura das páginas logadas: barra superior, menu lateral e conteúdo (front-componentes-e-layout.md §9). */
export function CascaAplicacao({ variante, itens, recursosTopo, usuario, aoSair, avisoTopo, acaoTopo, children }: PropsCasca) {
  const ativo = itemAtivo(usePathname(), itens);
  const [painelAberto, setPainelAberto] = useState(false);
  return (
    <ProvedorDica>
      <div className="relative flex min-h-screen flex-col bg-fundo">
        {/* O foco vai ao conteúdo também onde o navegador não o move sozinho ao seguir a âncora. */}
        <a
          href="#conteudo"
          onClick={() => document.getElementById('conteudo')?.focus()}
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-controle focus:bg-fundo focus:px-4 focus:py-2 focus:text-corpo focus:text-primaria focus:shadow-flutuante"
        >
          Pular para o conteúdo
        </a>
        <header data-barra-superior className="flex h-16 items-center gap-2 border-b border-borda px-6 max-md:px-3">
          <button type="button" aria-label="Abrir menu" onClick={() => setPainelAberto(true)} className={`${BOTAO_ICONE} md:hidden`}>
            <Menu aria-hidden strokeWidth={1.75} className="size-5" />
          </button>
          {/* Logo horizontal do Manual da Marca v1.0: 32px de altura na barra de 64px, arquivos em apps/web/public.
              A versão escura entra no tema escuro (CASCA-50); sem texto alternativo, para o leitor de tela não ler duas vezes.
              O nome do link vem do aria-label: no tema escuro a imagem com alt fica com display:none e não daria nome ao link. */}
          <Link href={variante === 'admin' ? '/admin' : '/inicio'} aria-label="Kofi Concursos" className="flex items-center">
            <Image src="/marca/kofi-concursos-horizontal.png" alt="Kofi Concursos" width={436} height={104} priority className="h-8 w-auto dark:hidden" />
            <Image src="/marca/kofi-concursos-horizontal_dark.png" alt="" width={436} height={104} priority className="hidden h-8 w-auto dark:block" />
          </Link>
        </header>
        {/* Ocupa o resto da altura da tela: o menu lateral e a borda dele vão até o fim (C1). */}
        <div className="flex flex-1">
          <nav aria-label="Menu principal" className="w-60 shrink-0 border-r border-borda p-3 max-lg:w-16 max-md:hidden">
            <ListaItens itens={itens} ativo={ativo} lateral />
          </nav>
          {/* Recursos e conta: no DOM depois do menu, para o Tab seguir logo → itens → conta (CASCA-15); na tela, no canto da barra superior. */}
          <div data-barra-superior className="absolute right-6 top-0 flex h-16 items-center gap-2 max-md:right-3">
            {acaoTopo}
            {recursosTopo.map(({ chave, rotulo, icone: Icone }) => (
              <button key={chave} type="button" aria-label={rotulo} className={BOTAO_ICONE}>
                <Icone aria-hidden strokeWidth={1.75} className="size-5" />
              </button>
            ))}
            <MenuConta usuario={usuario} aoSair={aoSair} />
          </div>
          <main id="conteudo" tabIndex={-1} className="mx-auto w-full max-w-conteudo px-6 py-8 outline-none">
            {avisoTopo && <div className="mb-6">{avisoTopo}</div>}
            {children}
          </main>
        </div>
        <Painel aberto={painelAberto} aoMudar={setPainelAberto} titulo="Menu principal" rotuloFechar="Fechar menu">
          <nav>
            <ListaItens itens={itens} ativo={ativo} lateral={false} aoEscolher={() => setPainelAberto(false)} />
          </nav>
        </Painel>
      </div>
    </ProvedorDica>
  );
}
