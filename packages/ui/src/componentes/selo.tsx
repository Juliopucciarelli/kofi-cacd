import { cva } from 'class-variance-authority';

const estilos = cva('inline-flex items-center rounded-controle px-1.5 py-0.5 text-meta font-semibold', {
  variants: { variante: { gratis: 'bg-primaria-suave text-primaria' } },
});

/** Selo curto ao lado de um rótulo. Outras variantes nascem com a feature que precisar. */
export function Selo({ variante, children }: { variante: 'gratis'; children: string }) {
  return <span className={estilos({ variante })}>{children}</span>;
}
