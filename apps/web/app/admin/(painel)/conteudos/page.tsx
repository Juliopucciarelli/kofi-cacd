import { CabecalhoPagina, classesBotao } from '@kofi/ui';
import { Plus } from 'lucide-react';
import Link from 'next/link';
import type { SearchParams } from 'nuqs/server';
import { painelConteudos } from '../../../../servidor/conteudos/painel-conteudos';
import { abrirPaginaDeImportacao } from '../_importacao/abrir-pagina';
import { ListaApostilas } from './lista-apostilas';
import { lerParametrosLista } from './parametros-lista';
import { TelaConteudos } from './tela-conteudos';

/**
 * Conteúdos: o concurso, a última importação de apostilas, a importação dos .md e a lista de apostilas com
 * busca, filtros e página da URL (CONTEUDO-01, CONTEUDO-15 a CONTEUDO-17).
 */
export default async function PaginaConteudos({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const concursoPedido = await abrirPaginaDeImportacao(searchParams);
  const { pagina, trilha, status, q } = lerParametrosLista(await searchParams);
  const { concursos, concursoId, ultima, lista } = await painelConteudos(concursoPedido, {
    pagina: pagina ?? undefined,
    trilha: trilha ?? undefined,
    status: status ?? undefined,
    q: q ?? undefined,
  });

  return (
    <div className="flex flex-col gap-6">
      <CabecalhoPagina
        titulo="Conteúdos"
        acoes={
          concursoId && (
            <Link href={`/admin/conteudos/nova?concurso=${concursoId}`} className={classesBotao({ variante: 'primario' })}>
              <Plus aria-hidden strokeWidth={1.75} className="size-5" />
              Nova apostila
            </Link>
          )
        }
      />
      <TelaConteudos concursos={concursos.map(({ id, nome }) => ({ valor: id, rotulo: nome }))} concursoId={concursoId} ultima={ultima} />
      {lista && <ListaApostilas lista={lista} />}
    </div>
  );
}
