import { CabecalhoPagina } from '@kofi/ui';
import { paginaNovaApostila } from '../../../../../servidor/conteudos/apostilas';
import { abrirPaginaDeImportacao } from '../../_importacao/abrir-pagina';
import { FormularioNovaApostila } from '../formulario-apostila';

/** "Nova apostila" no concurso de `?concurso=` (o CACD quando nenhum vem): frente, subtópico, trilha e Markdown (CONTEUDO-18, ADMIMP-10). */
export default async function PaginaNovaApostila({ searchParams }: { searchParams: Promise<{ concurso?: string | string[] }> }) {
  const { concurso, frentes } = await paginaNovaApostila(await abrirPaginaDeImportacao(searchParams));
  return (
    <div className="flex flex-col gap-6">
      <CabecalhoPagina titulo="Nova apostila" />
      <p className="text-corpo text-texto-secundario">{concurso.nome}</p>
      <FormularioNovaApostila concursoId={concurso.id} frentes={frentes} />
    </div>
  );
}
