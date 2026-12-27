import { ErroDominio } from '@kofi/core';
import { CabecalhoPagina } from '@kofi/ui';
import { notFound } from 'next/navigation';
import { lerApostilaDoAdmin } from '../../../../../servidor/conteudos/apostilas';
import { abrirPaginaDeImportacao } from '../../_importacao/abrir-pagina';
import { FormularioEditarApostila } from '../formulario-apostila';
import { rotuloDe, TRILHAS } from '../rotulos';

async function apostilaOu404(id: string) {
  try {
    return await lerApostilaDoAdmin(id);
  } catch (erro) {
    if (erro instanceof ErroDominio && erro.codigo === 'nao_encontrado') notFound();
    throw erro;
  }
}

/** "Editar apostila": título, duração, status e Markdown; código, subtópico e trilha só aparecem (CONTEUDO-19). */
export default async function PaginaEditarApostila({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ concurso?: string | string[] }> }) {
  await abrirPaginaDeImportacao(searchParams);
  const apostila = await apostilaOu404((await params).id);
  return (
    <div className="flex flex-col gap-6">
      <CabecalhoPagina titulo="Editar apostila" />
      <dl className="flex flex-col gap-1 text-corpo">
        {[
          ['Código', apostila.codigo],
          ['Subtópico', `${apostila.subtopico.codigo} · ${apostila.subtopico.nome}`],
          ['Trilha', rotuloDe(TRILHAS, apostila.trilha)],
          ['Versão', String(apostila.versao)],
        ].map(([rotulo, valor]) => (
          <div key={rotulo} className="flex gap-2">
            <dt className="text-texto-secundario">{rotulo}</dt>
            <dd className="font-semibold text-texto">{valor}</dd>
          </div>
        ))}
      </dl>
      <FormularioEditarApostila apostila={apostila} />
    </div>
  );
}
