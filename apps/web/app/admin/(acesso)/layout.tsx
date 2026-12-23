import Image from 'next/image';
import type { ReactNode } from 'react';

/** Páginas de acesso do Admin (login, convite, redefinição): sem a casca, só o logo e o cartão. */
export default function LayoutAcessoAdmin({ children }: { children: ReactNode }) {
  return (
    <main id="conteudo" className="flex min-h-dvh flex-col items-center justify-center gap-8 bg-fundo-sutil p-6">
      <Image src="/marca/kofi-concursos-horizontal.png" alt="Kofi Concursos" width={436} height={104} priority className="h-10 w-auto dark:hidden" />
      <Image src="/marca/kofi-concursos-horizontal_dark.png" alt="" width={436} height={104} priority className="hidden h-10 w-auto dark:block" />
      <div className="w-full max-w-md rounded-cartao border border-borda bg-fundo p-8">{children}</div>
    </main>
  );
}
