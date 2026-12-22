import type { Metadata } from 'next';
import { Source_Sans_3, Source_Serif_4 } from 'next/font/google';
import type { ReactNode } from 'react';
import './globals.css';
import { Provedores } from './provedores';

export const metadata: Metadata = { title: 'Kofi CACD' };

// As variáveis ficam no <body>; o tokens.css as lê em `@theme inline` (font-sans, font-serifada).
const fonteSans = Source_Sans_3({ subsets: ['latin'], variable: '--fonte-source-sans' });
const fonteSerifada = Source_Serif_4({ subsets: ['latin'], variable: '--fonte-source-serif' });

// NFR-013: interface em português do Brasil.
export default function LayoutRaiz({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className={`${fonteSans.variable} ${fonteSerifada.variable} bg-fundo font-sans text-texto`}>
        <Provedores>{children}</Provedores>
      </body>
    </html>
  );
}
