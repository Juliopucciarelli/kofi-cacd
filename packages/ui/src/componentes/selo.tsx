import { cva } from 'class-variance-authority';

const estilos = cva('inline-flex items-center rounded-controle px-1.5 py-0.5 text-meta font-semibold', {
  variants: {
    variante: {
      gratis: 'bg-primaria-suave text-primaria',
      sucesso: 'bg-sucesso-suave text-sucesso',
      neutro: 'bg-fundo-destaque text-texto-secundario',
      aviso: 'bg-aviso-suave text-aviso',
      perigo: 'bg-perigo-suave text-perigo',
    },
  },
});

type VarianteSelo = 'gratis' | 'sucesso' | 'neutro' | 'aviso' | 'perigo';

/** Selo curto ao lado de um rótulo. Outras variantes nascem com a feature que precisar. */
export function Selo({ variante, children }: { variante: VarianteSelo; children: string }) {
  return <span className={estilos({ variante })}>{children}</span>;
}
