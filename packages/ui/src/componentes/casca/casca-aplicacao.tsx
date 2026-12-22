import type { ReactNode } from 'react';

/** Moldura das páginas logadas: barra superior e área de conteúdo (front-componentes-e-layout.md §9). */
export function CascaAplicacao({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-fundo">
      <header className="flex h-16 items-center border-b border-borda px-6">
        <span className="text-cartao font-semibold text-texto">Kofi CACD</span>
      </header>
      <main id="conteudo" tabIndex={-1} className="mx-auto w-full max-w-conteudo px-6 py-8">
        {children}
      </main>
    </div>
  );
}
