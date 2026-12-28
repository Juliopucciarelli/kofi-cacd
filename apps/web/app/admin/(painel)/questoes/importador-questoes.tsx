'use client';

import { PreviaImportacaoQuestoesRes } from '@kofi/contracts';
import { TabelaDados } from '@kofi/ui';
import { type EstadoImportador, ImportadorCsv } from '../_importacao/importador-csv';
import { GrupoDeTotais, PainelPrevia } from '../_importacao/painel-previa';

type Previa = Extract<PreviaImportacaoQuestoesRes, { tipo: 'previa' }>;
type GabaritoTrocado = Previa['gabaritosTrocados'][number];

/** Gabarito vazio é o da discursiva. */
const gabarito = (valor: string | null) => valor ?? 'Sem gabarito (discursiva)';

const COLUNAS_GABARITOS = [
  { id: 'codigo', titulo: 'Código', celula: (linha: GabaritoTrocado) => linha.codigo },
  { id: 'anterior', titulo: 'Gabarito anterior', celula: (linha: GabaritoTrocado) => gabarito(linha.anterior) },
  { id: 'novo', titulo: 'Gabarito novo', celula: (linha: GabaritoTrocado) => gabarito(linha.novo) },
];

type PropsImportador = {
  concursos: { valor: string; rotulo: string }[];
  concursoId: string;
  /** Chamado quando a confirmação cria a importação. */
  aoIniciar?: () => void;
  aoMudarEstado?: (estado: EstadoImportador) => void;
};

/** Escolha do concurso e do CSV de questões, "Ver prévia", o resumo do que a importação faria e "Confirmar importação" (IMPQ-01 a IMPQ-04, IMPQ-15). */
export function ImportadorQuestoes({ concursos, concursoId, aoIniciar, aoMudarEstado }: PropsImportador) {
  return (
    <ImportadorCsv
      concursos={concursos}
      concursoId={concursoId}
      aoIniciar={aoIniciar}
      aoMudarEstado={aoMudarEstado}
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
  const contagens: [string, number][] = [
    ['Novas', previa.novas],
    ['Alteradas', previa.alteradas],
    ['Iguais', previa.iguais],
    ['No banco e fora do arquivo', previa.ausentes],
    ['Linhas recusadas', previa.recusadas.length],
  ];
  return (
    <PainelPrevia contagens={contagens} recusadas={previa.recusadas}>
      <GrupoDeTotais
        titulo="Válidas por tipo"
        itens={[
          { rotulo: 'Certo/errado', total: previa.porTipo.certo_errado },
          { rotulo: 'Múltipla escolha', total: previa.porTipo.multipla_escolha },
          { rotulo: 'Discursiva', total: previa.porTipo.discursiva },
        ]}
      />
      <GrupoDeTotais
        titulo="Válidas por origem"
        itens={[
          { rotulo: 'CACD oficial', total: previa.porOrigem.cacd_oficial },
          { rotulo: 'Mesma banca', total: previa.porOrigem.mesma_banca },
          { rotulo: 'Inédita', total: previa.porOrigem.inedita },
        ]}
      />
      {previa.gabaritosTrocados.length > 0 && (
        <TabelaDados
          rotulo="Gabaritos trocados"
          colunas={COLUNAS_GABARITOS}
          linhas={previa.gabaritosTrocados}
          chaveDaLinha={(linha) => linha.codigo}
        />
      )}
    </PainelPrevia>
  );
}
