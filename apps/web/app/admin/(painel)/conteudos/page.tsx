import type { SearchParams } from 'nuqs/server';
import { painelConteudos } from '../../../../servidor/conteudos/painel-conteudos';
import { abrirPaginaDeImportacao } from '../_importacao/abrir-pagina';
import { ListaApostilas } from './lista-apostilas';
import { lerParametrosLista } from './parametros-lista';
import { TelaConteudos } from './tela-conteudos';

/**
 * Conteúdos: o concurso, a lista de apostilas com busca, filtros e página da URL, e a importação dos .md no
 * modal "Importar" (ADMIMP-01, CONTEUDO-15 a CONTEUDO-17).
 */
export default async function PaginaConteudos({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const concursoPedido = await abrirPaginaDeImportacao(searchParams);
  const { pagina, trilha, status, frente, q } = lerParametrosLista(await searchParams);
  const { concursos, concursoId, ultima, frentes, arvore, lista } = await painelConteudos(concursoPedido, {
    pagina: pagina ?? undefined,
    trilha: trilha ?? undefined,
    status: status ?? undefined,
    frente: frente ?? undefined,
    q: q ?? undefined,
  });

  return (
    <TelaConteudos concursos={concursos.map(({ id, nome }) => ({ valor: id, rotulo: nome }))} concursoId={concursoId} ultima={ultima}>
      {lista && (
        <ListaApostilas
          lista={lista}
          frentes={frentes.map(({ id, codigo, nome }) => ({ valor: id, rotulo: `${codigo} · ${nome}` }))}
          emMassa={{ concursoId, arvore }}
        />
      )}
    </TelaConteudos>
  );
}
