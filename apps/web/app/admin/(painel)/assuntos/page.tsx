import { CabecalhoPagina } from '@kofi/ui';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { acessoDaArea } from '../../../../servidor/acesso/decidir-acesso-pagina';
import { painelArvore } from '../../../../servidor/assuntos/painel-arvore';
import { TelaArvore } from './tela-arvore';

/** Árvore de Assuntos: o concurso, os totais da árvore dele, a última importação e a importação do CSV do edital (ARVORE-01, ARVORE-22, ARVORE-26). */
export default async function PaginaAssuntos({ searchParams }: { searchParams: Promise<{ concurso?: string | string[] }> }) {
  const acesso = await acessoDaArea('admin', await headers());
  if (acesso.tipo === 'redirecionar') redirect(acesso.para);
  const { concurso } = await searchParams;
  const { concursos, concursoId, totais, ultima } = await painelArvore(typeof concurso === 'string' ? concurso : undefined);

  return (
    <div className="flex flex-col gap-6">
      <CabecalhoPagina titulo="Árvore de Assuntos" />
      <dl className="grid grid-cols-3 gap-4 rounded-cartao border border-borda p-4">
        {[
          ['Frentes', totais.frentes],
          ['Itens', totais.itens],
          ['Subtópicos', totais.subtopicos],
        ].map(([rotulo, total]) => (
          <div key={rotulo} className="flex flex-col gap-1">
            <dt className="text-meta text-texto-secundario">{rotulo}</dt>
            <dd className="text-secao font-semibold text-texto">{total}</dd>
          </div>
        ))}
      </dl>
      <TelaArvore concursos={concursos.map(({ id, nome }) => ({ valor: id, rotulo: nome }))} concursoId={concursoId} ultima={ultima} />
    </div>
  );
}
