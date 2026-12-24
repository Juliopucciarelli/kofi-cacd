'use client';

import { PreviaImportacaoQuestoesRes } from '@kofi/contracts';
import { ImportadorCsv } from '../_importacao/importador-csv';

type Previa = Extract<PreviaImportacaoQuestoesRes, { tipo: 'previa' }>;

type PropsImportador = {
  concursos: { valor: string; rotulo: string }[];
  concursoId: string;
};

/** Escolha do concurso e do CSV de questões, "Ver prévia" e o resumo do que a importação faria (IMPQ-01, IMPQ-03, IMPQ-15). */
export function ImportadorQuestoes({ concursos, concursoId }: PropsImportador) {
  return (
    <ImportadorCsv
      concursos={concursos}
      concursoId={concursoId}
      rotuloArquivo="CSV de questões"
      rotaPagina="/admin/questoes"
      urlApi="/api/v1/admin/questoes/importacoes"
      rotulo="Importação de questões"
      textoEmAndamento="As questões estão sendo gravadas. As linhas recusadas na prévia ficam de fora."
      esquemaPrevia={PreviaImportacaoQuestoesRes}
      painelPrevia={(previa: Previa) => <PainelPreviaQuestoes previa={previa} />}
    />
  );
}

function PainelPreviaQuestoes({ previa }: { previa: Previa }) {
  return (
    <div className="flex flex-col gap-6" aria-label="Prévia da importação" role="region">
      <h2 className="text-secao font-semibold text-texto">Prévia da importação</h2>
      <dl className="grid grid-cols-2 gap-4 sm:grid-cols-5">
        <div className="flex flex-col gap-1">
          <dt className="text-meta text-texto-secundario">Novas</dt>
          <dd className="text-cartao font-semibold text-texto">{previa.novas}</dd>
        </div>
      </dl>
    </div>
  );
}
