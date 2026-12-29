import Image from 'next/image';
import type { ReactNode } from 'react';

/**
 * Moldura das páginas fora da casca: o logo centrado sobre um cartão. Usada pela entrada do aluno e pela
 * escolha do concurso (AD-021); `depois` fica abaixo do cartão (o rodapé jurídico da entrada).
 */
export function MolduraEntrada({ children, depois }: { children: ReactNode; depois?: ReactNode }) {
  return (
    <main id="conteudo" className="flex min-h-dvh flex-col items-center justify-center gap-8 bg-fundo-sutil p-6 max-md:p-4">
      <Image src="/marca/kofi-concursos-horizontal.png" alt="Kofi Concursos" width={436} height={104} priority className="h-10 w-auto dark:hidden" />
      <Image src="/marca/kofi-concursos-horizontal_dark.png" alt="" width={436} height={104} priority className="hidden h-10 w-auto dark:block" />
      <div className="flex w-full max-w-md flex-col gap-4 rounded-cartao border border-borda bg-fundo p-8 max-md:p-6">{children}</div>
      {depois}
    </main>
  );
}
