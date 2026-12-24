import { CabecalhoPagina } from '@kofi/ui';
import { painelRaioX } from '../../../../servidor/raiox/painel-raiox';
import { abrirPaginaDeImportacao } from '../_importacao/abrir-pagina';
import { Totais } from '../_importacao/totais';
import { TelaRaioX } from './tela-raiox';

/** Raio X: o concurso, os totais do Raio X dele, a última importação e a importação do CSV do edital (ARVORE-01, ARVORE-22, ARVORE-26). */
export default async function PaginaRaioX({ searchParams }: { searchParams: Promise<{ concurso?: string | string[] }> }) {
  const { concursos, concursoId, totais, ultima } = await painelRaioX(await abrirPaginaDeImportacao(searchParams));

  return (
    <div className="flex flex-col gap-6">
      <CabecalhoPagina titulo="Raio X" />
      <Totais
        itens={[
          ['Frentes', totais.frentes],
          ['Itens', totais.itens],
          ['Subtópicos', totais.subtopicos],
        ]}
      />
      <TelaRaioX concursos={concursos.map(({ id, nome }) => ({ valor: id, rotulo: nome }))} concursoId={concursoId} ultima={ultima} />
    </div>
  );
}
