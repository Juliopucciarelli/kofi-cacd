import { CabecalhoPagina } from '@kofi/ui';
import { painelConteudos } from '../../../../servidor/conteudos/painel-conteudos';
import { abrirPaginaDeImportacao } from '../_importacao/abrir-pagina';
import { TelaConteudos } from './tela-conteudos';

/** Conteúdos: o concurso, a última importação de apostilas e a importação dos .md (CONTEUDO-01, CONTEUDO-15). */
export default async function PaginaConteudos({ searchParams }: { searchParams: Promise<{ concurso?: string | string[] }> }) {
  const { concursos, concursoId, ultima } = await painelConteudos(await abrirPaginaDeImportacao(searchParams));

  return (
    <div className="flex flex-col gap-6">
      <CabecalhoPagina titulo="Conteúdos" />
      <TelaConteudos concursos={concursos.map(({ id, nome }) => ({ valor: id, rotulo: nome }))} concursoId={concursoId} ultima={ultima} />
    </div>
  );
}
