'use client';

import { type ImportacaoApostilasReq, PreviaImportacaoApostilasRes } from '@kofi/contracts';
import { TabelaDados } from '@kofi/ui';
import { type EstadoImportador, ImportadorCsv, textoDoArquivo } from '../_importacao/importador-csv';
import { GrupoDeTotais, PainelPrevia } from '../_importacao/painel-previa';

type Previa = Extract<PreviaImportacaoApostilasRes, { tipo: 'previa' }>;
type Recusado = Previa['recusadas'][number];

const COLUNAS_RECUSADOS = [
  { id: 'arquivo', titulo: 'Arquivo', celula: (linha: Recusado) => linha.arquivo },
  { id: 'motivo', titulo: 'Motivo', celula: (linha: Recusado) => linha.motivo },
];

/** O corpo da prévia e da confirmação: o concurso e cada .md com o nome e o texto exato. */
async function corpoDasApostilas(arquivos: File[], concursoId: string): Promise<ImportacaoApostilasReq> {
  return { concursoId, arquivos: await Promise.all(arquivos.map(async (arquivo) => ({ nome: arquivo.name, conteudo: await textoDoArquivo(arquivo) }))) };
}

type PropsImportador = {
  concursos: { valor: string; rotulo: string }[];
  concursoId: string;
  /** Chamado quando a confirmação cria a importação. */
  aoIniciar?: () => void;
  aoMudarEstado?: (estado: EstadoImportador) => void;
};

/** Escolha do concurso e dos .md das apostilas, "Ver prévia" e o resumo do que a importação faria (CONTEUDO-01, CONTEUDO-07). */
export function ImportadorApostilas({ concursos, concursoId, aoIniciar, aoMudarEstado }: PropsImportador) {
  return (
    <ImportadorCsv
      concursos={concursos}
      concursoId={concursoId}
      aoIniciar={aoIniciar}
      aoMudarEstado={aoMudarEstado}
      rotuloArquivo="Arquivos .md das apostilas"
      rotaPagina="/admin/conteudos"
      urlApi="/api/v1/admin/conteudos/importacoes"
      rotulo="Importação de apostilas"
      textoEmAndamento="As apostilas estão sendo gravadas. Os arquivos recusados na prévia ficam de fora."
      esquemaPrevia={PreviaImportacaoApostilasRes}
      painelPrevia={(previa: Previa) => <PainelPreviaApostilas previa={previa} />}
      aceita=".md,text/markdown"
      multiplos
      mensagens={{ semArquivo: 'Escolha os arquivos .md.', grande: 'Os arquivos passam de 25 MB.' }}
      montarCorpo={corpoDasApostilas}
    />
  );
}

function PainelPreviaApostilas({ previa }: { previa: Previa }) {
  const contagens: [string, number][] = [
    ['Novas', previa.novas],
    ['Alteradas', previa.alteradas],
    ['Iguais', previa.iguais],
    ['Arquivos recusados', previa.recusadas.length],
  ];
  return (
    <PainelPrevia contagens={contagens} recusadas={[]}>
      <GrupoDeTotais
        titulo="Novas e alteradas por trilha"
        itens={[
          { rotulo: 'Iniciante', total: previa.porTrilha.iniciante },
          { rotulo: 'Avançada', total: previa.porTrilha.avancado },
        ]}
      />
      {previa.recusadas.length > 0 && (
        <TabelaDados rotulo="Arquivos recusados" colunas={COLUNAS_RECUSADOS} linhas={previa.recusadas} chaveDaLinha={(linha) => linha.arquivo} />
      )}
    </PainelPrevia>
  );
}
