import { CabecalhoPagina } from '@kofi/ui';
import { painelConteudos } from '../../../../servidor/conteudos/painel-conteudos';
import { abrirPaginaDeImportacao } from '../_importacao/abrir-pagina';
import { ImportadorApostilas } from './importador-apostilas';

/** Conteúdos: o concurso e a importação das apostilas em .md (CONTEUDO-01). */
export default async function PaginaConteudos({ searchParams }: { searchParams: Promise<{ concurso?: string | string[] }> }) {
  const { concursos, concursoId } = await painelConteudos(await abrirPaginaDeImportacao(searchParams));

  return (
    <div className="flex flex-col gap-6">
      <CabecalhoPagina titulo="Conteúdos" />
      <ImportadorApostilas concursos={concursos.map(({ id, nome }) => ({ valor: id, rotulo: nome }))} concursoId={concursoId} />
    </div>
  );
}
