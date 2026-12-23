import { COR_FUNDO, COR_TEMA } from '@kofi/ui';
import type { MetadataRoute } from 'next';

/** Manifest do PWA, servido em /manifest.webmanifest (CASCA-42). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Kofi CACD',
    short_name: 'Kofi',
    start_url: '/inicio',
    display: 'standalone',
    lang: 'pt-BR',
    theme_color: COR_TEMA,
    background_color: COR_FUNDO,
    icons: [
      { src: '/icones/192', sizes: '192x192', type: 'image/png' },
      { src: '/icones/512', sizes: '512x512', type: 'image/png' },
      { src: '/icones/512-maskable', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
