import { ChevronLeft, ChevronRight } from 'lucide-react';
import { classesBotao } from './botao.js';

type PropsPaginacao = {
  pagina: number;
  totalPaginas: number;
  /** O endereço de cada página, com o `?pagina=` que a página lê. */
  hrefDaPagina: (pagina: number) => string;
};

/** "Anterior", "Página X de Y" e "Próxima", em links. Some com uma página só. */
export function Paginacao({ pagina, totalPaginas, hrefDaPagina }: PropsPaginacao) {
  if (totalPaginas <= 1) return null;
  return (
    <nav aria-label="Paginação" className="flex items-center justify-end gap-2">
      {pagina > 1 && (
        <a href={hrefDaPagina(pagina - 1)} className={classesBotao({ variante: 'secundario' })}>
          <ChevronLeft aria-hidden strokeWidth={1.75} className="size-5" />
          Anterior
        </a>
      )}
      <span aria-current="page" className="px-2 text-corpo text-texto-secundario">
        Página {pagina} de {totalPaginas}
      </span>
      {pagina < totalPaginas && (
        <a href={hrefDaPagina(pagina + 1)} className={classesBotao({ variante: 'secundario' })}>
          Próxima
          <ChevronRight aria-hidden strokeWidth={1.75} className="size-5" />
        </a>
      )}
    </nav>
  );
}
