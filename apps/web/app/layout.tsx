import { SCRIPT_TEMA } from '@kofi/ui';
import type { Metadata } from 'next';
import { Source_Sans_3, Source_Serif_4 } from 'next/font/google';
import type { ReactNode } from 'react';
import './globals.css';
import { Provedores } from './provedores';

// O manifest e o apple-touch-icon entram no <head> de toda página (CASCA-43).
export const metadata: Metadata = {
  title: 'Kofi CACD',
  manifest: '/manifest.webmanifest',
  icons: { apple: { url: '/icones/180', sizes: '180x180', type: 'image/png' } },
};

// As variáveis ficam no <body>; o tokens.css as lê em `@theme inline` (font-sans, font-serifada).
const fonteSans = Source_Sans_3({ subsets: ['latin'], variable: '--fonte-source-sans' });
const fonteSerifada = Source_Serif_4({ subsets: ['latin'], variable: '--fonte-source-serif' });

// NFR-013: interface em português do Brasil.
export default function LayoutRaiz({ children }: { children: ReactNode }) {
  return (
    // O script do <head> troca data-tema antes da hidratação: o aviso de atributo diferente não vale aqui (CASCA-49).
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        {/* Texto fixo do próprio código, sem dado do usuário: roda antes da primeira pintura. */}
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA }} />
      </head>
      <body className={`${fonteSans.variable} ${fonteSerifada.variable} bg-fundo font-sans text-texto`}>
        <Provedores>{children}</Provedores>
      </body>
    </html>
  );
}
