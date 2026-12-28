'use client';

import { PreviaImportacaoRaioXRes } from '@kofi/contracts';
import { Aviso } from '@kofi/ui';
import { type EstadoImportador, ImportadorCsv } from '../_importacao/importador-csv';
import { GrupoDeTotais, PainelPrevia as PainelPreviaComum } from '../_importacao/painel-previa';

type Previa = Extract<PreviaImportacaoRaioXRes, { tipo: 'previa' }>;

type PropsImportador = {
  concursos: { valor: string; rotulo: string }[];
  concursoId: string;
  /** Chamado quando a confirmação cria a importação. */
  aoIniciar?: () => void;
  aoMudarEstado?: (estado: EstadoImportador) => void;
};

/** Escolha do concurso e do CSV, "Ver prévia", o resumo do que a importação faria e "Confirmar importação" (ARVORE-01, ARVORE-02, ARVORE-04, ARVORE-15, ARVORE-19). */
export function ImportadorRaioX({ concursos, concursoId, aoIniciar, aoMudarEstado }: PropsImportador) {
  return (
    <ImportadorCsv
      concursos={concursos}
      concursoId={concursoId}
      aoIniciar={aoIniciar}
      aoMudarEstado={aoMudarEstado}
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
    <PainelPreviaComum contagens={contagens} recusadas={previa.recusadas}>
      <GrupoDeTotais titulo="Subtópicos por faixa de incidência" itens={previa.porFaixa} />
      {previa.ausentes.length > 0 && (
        <Aviso tipo="informacao" titulo="Assuntos que não estão no arquivo">
          Continuam no banco como estão: {previa.ausentes.join(', ')}.
        </Aviso>
      )}
    </PainelPreviaComum>
  );
}
