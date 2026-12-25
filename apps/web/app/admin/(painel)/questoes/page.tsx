import { CabecalhoPagina } from '@kofi/ui';
import { painelQuestoes } from '../../../../servidor/questoes/painel-questoes';
import { abrirPaginaDeImportacao } from '../_importacao/abrir-pagina';
import { Totais } from '../_importacao/totais';
import { TelaQuestoes } from './tela-questoes';

/** Questões: o concurso, as questões dele por tipo, a última importação e a importação do CSV de questões (IMPQ-01, IMPQ-19, IMPQ-22). */
export default async function PaginaQuestoes({ searchParams }: { searchParams: Promise<{ concurso?: string | string[] }> }) {
  const { concursos, concursoId, totais, ultima } = await painelQuestoes(await abrirPaginaDeImportacao(searchParams));

  return (
    <div className="flex flex-col gap-6">
      <CabecalhoPagina titulo="Questões" />
      <Totais
        itens={[
          ['Certo/errado', totais.certoErrado],
          ['Múltipla escolha', totais.multiplaEscolha],
          ['Discursiva', totais.discursiva],
        ]}
      />
      <TelaQuestoes concursos={concursos.map(({ id, nome }) => ({ valor: id, rotulo: nome }))} concursoId={concursoId} ultima={ultima} />
    </div>
  );
}
