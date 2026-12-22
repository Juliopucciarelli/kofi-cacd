import { type CxOptions, cx } from 'class-variance-authority';
import { extendTailwindMerge } from 'tailwind-merge';

// Os tamanhos de texto do Kofi (tokens.css) são tamanho, não cor: sem isto o merge apagaria `text-texto`.
const juntar = extendTailwindMerge({
  extend: { classGroups: { 'font-size': [{ text: ['display', 'secao', 'cartao', 'corpo', 'leitura', 'meta'] }] } },
});

/** Junta classes resolvendo conflitos do Tailwind. */
export function cn(...entradas: CxOptions): string {
  return juntar(cx(...entradas));
}
