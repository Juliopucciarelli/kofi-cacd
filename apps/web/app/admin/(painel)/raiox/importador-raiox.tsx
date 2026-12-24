'use client';

import { PreviaImportacaoRaioXRes } from '@kofi/contracts';
import { Aviso, TabelaDados } from '@kofi/ui';
import { ImportadorCsv } from '../_importacao/importador-csv';

type Previa = Extract<PreviaImportacaoRaioXRes, { tipo: 'previa' }>;
type Recusada = Previa['recusadas'][number];

const COLUNAS_RECUSADAS = [
  { id: 'linha', titulo: 'Linha', celula: (linha: Recusada) => linha.linha },
  { id: 'coluna', titulo: 'Coluna', celula: (linha: Recusada) => linha.coluna },
  { id: 'motivo', titulo: 'Motivo', celula: (linha: Recusada) => linha.motivo },
];

type PropsImportador = {
  concursos: { valor: string; rotulo: string }[];
  concursoId: string;
  /** Chamado quando a confirmação cria a importação. */
  aoIniciar?: () => void;
};

/** Escolha do concurso e do CSV, "Ver prévia", o resumo do que a importação faria e "Confirmar importação" (ARVORE-01, ARVORE-02, ARVORE-04, ARVORE-15, ARVORE-19). */
export function ImportadorRaioX({ concursos, concursoId, aoIniciar }: PropsImportador) {
  return (
    <ImportadorCsv
      concursos={concursos}
      concursoId={concursoId}
      aoIniciar={aoIniciar}
      rotuloArquivo="CSV do Raio X"
      rotaPagina="/admin/raiox"
      urlApi="/api/v1/admin/raiox/importacoes"
      rotulo="Importação do Raio X"
      textoEmAndamento="O Raio X está sendo gravado. As linhas recusadas na prévia ficam de fora."
      esquemaPrevia={PreviaImportacaoRaioXRes}
      painelPrevia={(previa: Previa) => <PainelPrevia previa={previa} />}
    />
  );
}

function PainelPrevia({ previa }: { previa: Previa }) {
  const contagens: [string, number][] = [
    ['Novos', previa.novos],
    ['Alterados', previa.alterados],
    ['Iguais', previa.iguais],
    ['Pais deduzidos pelo código', previa.paisDeduzidos],
    ['Linhas recusadas', previa.recusadas.length],
  ];
  return (
    <div className="flex flex-col gap-6" aria-label="Prévia da importação" role="region">
      <h2 className="text-secao font-semibold text-texto">Prévia da importação</h2>
      <dl className="grid grid-cols-2 gap-4 sm:grid-cols-5">
        {contagens.map(([rotulo, total]) => (
          <div key={rotulo} className="flex flex-col gap-1">
            <dt className="text-meta text-texto-secundario">{rotulo}</dt>
            <dd className="text-cartao font-semibold text-texto">{total}</dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-col gap-2">
        <h3 className="text-cartao font-semibold text-texto">Subtópicos por faixa de incidência</h3>
        <ul className="flex flex-wrap gap-4 text-corpo text-texto">
          {previa.porFaixa.map((faixa) => (
            <li key={faixa.faixa}>
              {faixa.rotulo}: <span className="font-semibold">{faixa.total}</span>
            </li>
          ))}
        </ul>
      </div>
      {previa.ausentes.length > 0 && (
        <Aviso tipo="informacao" titulo="Assuntos que não estão no arquivo">
          Continuam no banco como estão: {previa.ausentes.join(', ')}.
        </Aviso>
      )}
      {previa.recusadas.length > 0 && (
        <TabelaDados rotulo="Linhas recusadas" colunas={COLUNAS_RECUSADAS} linhas={previa.recusadas} chaveDaLinha={(linha) => `${linha.linha}-${linha.coluna}`} />
      )}
    </div>
  );
}
