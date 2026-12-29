import type { SearchParams } from 'nuqs/server';
import { painelQuestoes } from '../../../../servidor/questoes/painel-questoes';
import { abrirPaginaDeImportacao } from '../_importacao/abrir-pagina';
import { Totais } from '../_importacao/totais';
import { ListaQuestoes } from './lista-questoes';
import { lerParametrosListaQuestoes } from './parametros-lista';
import { TelaQuestoes } from './tela-questoes';

/**
 * Questões: o concurso, as questões dele por tipo, a faixa da última importação, a importação do CSV no modal e a
 * lista com busca, filtros e página da URL (ADMIMP-07, IMPQ-19, IMPQ-22, ARVORE-40).
 */
export default async function PaginaQuestoes({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const concursoPedido = await abrirPaginaDeImportacao(searchParams);
  const { pagina, frente, tipo, situacao, q } = lerParametrosListaQuestoes(await searchParams);
  const { concursos, concursoId, totais, ultima, frentes, arvore, lista } = await painelQuestoes(concursoPedido, {
    pagina: pagina ?? undefined,
    frente: frente ?? undefined,
    tipo: tipo ?? undefined,
    situacao: situacao ?? undefined,
    q: q ?? undefined,
  });

  return (
    <TelaQuestoes concursos={concursos.map(({ id, nome }) => ({ valor: id, rotulo: nome }))} concursoId={concursoId} ultima={ultima}>
      <Totais
        itens={[
          ['Certo/errado', totais.certoErrado],
          ['Múltipla escolha', totais.multiplaEscolha],
          ['Discursiva', totais.discursiva],
        ]}
      />
      {lista && <ListaQuestoes concursoId={concursoId} lista={lista} arvore={arvore} frentes={frentes.map(({ id, codigo, nome }) => ({ valor: id, rotulo: `${codigo} · ${nome}` }))} />}
    </TelaQuestoes>
  );
}
