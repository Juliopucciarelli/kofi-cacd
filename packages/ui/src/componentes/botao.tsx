import { cva } from 'class-variance-authority';
import { LoaderCircle } from 'lucide-react';
import type { ButtonHTMLAttributes } from 'react';
import { cn } from '../utilitarios/cn.js';

/** Classes do botão, também para links que parecem botão. Outras variantes nascem com a feature que precisar. */
export const classesBotao = cva(
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-controle px-4 text-corpo font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primaria',
  {
    variants: {
      variante: {
        primario: 'bg-primaria text-texto-inverso hover:bg-primaria-hover',
        secundario: 'border border-borda-campo bg-fundo text-texto hover:bg-fundo-hover',
        fantasma: 'text-primaria hover:bg-fundo-hover',
      },
    },
  },
);

type PropsBotao = ButtonHTMLAttributes<HTMLButtonElement> & {
  variante: 'primario' | 'secundario' | 'fantasma';
  /** Envio em andamento: desabilita, marca `aria-busy` e mostra o giro antes do texto (ADMAUTH-14). */
  carregando?: boolean;
};

export function Botao({ variante, className, type = 'button', carregando = false, disabled, children, ...resto }: PropsBotao) {
  return (
    <button
      type={type}
      className={cn(classesBotao({ variante }), className)}
      disabled={disabled || carregando}
      aria-busy={carregando || undefined}
      {...resto}
    >
      {carregando && <LoaderCircle aria-hidden strokeWidth={1.75} className="size-5 animate-spin" />}
      {children}
    </button>
  );
}
