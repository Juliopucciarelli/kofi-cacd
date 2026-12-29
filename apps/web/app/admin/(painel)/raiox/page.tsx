import { painelRaioX } from '../../../../servidor/raiox/painel-raiox';
import { abrirPaginaDeImportacao } from '../_importacao/abrir-pagina';
import { Totais } from '../_importacao/totais';
import { ColunasRaioX } from './colunas-raiox';
import { TelaRaioX } from './tela-raiox';

/**
 * Raio X: o concurso, os totais do Raio X dele, a faixa da última importação, a importação do CSV no modal e o
 * Raio X em colunas com a exclusão em massa (ADMIMP-08, ARVORE-22, ARVORE-26, ARVORE-32).
 */
export default async function PaginaRaioX({ searchParams }: { searchParams: Promise<{ concurso?: string | string[] }> }) {
  const { concursos, concursoId, totais, ultima, arvore } = await painelRaioX(await abrirPaginaDeImportacao(searchParams));

  return (
    <TelaRaioX concursos={concursos.map(({ id, nome }) => ({ valor: id, rotulo: nome }))} concursoId={concursoId} ultima={ultima}>
      <Totais
        itens={[
          ['Frentes', totais.frentes],
          ['Itens', totais.itens],
          ['Subtópicos', totais.subtopicos],
        ]}
      />
      <ColunasRaioX key={concursoId} concursoId={concursoId} arvore={arvore} />
    </TelaRaioX>
  );
}
