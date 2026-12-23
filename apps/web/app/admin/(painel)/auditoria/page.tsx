import { CabecalhoPagina, Paginacao } from '@kofi/ui';
import { listarAuditoriaDaTela } from '../../../../servidor/admins/listar-auditoria';
import { TabelaAuditoria } from './tabela-auditoria';

/** Auditoria: as ações dos admins, a mais nova primeiro, 50 por página (ADMAUTH-43 a ADMAUTH-45). */
export default async function PaginaAuditoria({ searchParams }: { searchParams: Promise<{ pagina?: string | string[] }> }) {
  const { pagina: pedida } = await searchParams;
  const { linhas, pagina, totalPaginas } = await listarAuditoriaDaTela(typeof pedida === 'string' ? pedida : undefined);

  return (
    <div className="flex flex-col gap-6">
      <CabecalhoPagina titulo="Auditoria" />
      <TabelaAuditoria linhas={linhas} />
      <Paginacao pagina={pagina} totalPaginas={totalPaginas} hrefDaPagina={(numero) => `/admin/auditoria?pagina=${numero}`} />
    </div>
  );
}
