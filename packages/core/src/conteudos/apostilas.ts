import type { ArquivoMd } from './envio.js';

export type TrilhaApostila = 'iniciante' | 'avancado';

/** Uma apostila válida do envio, pronta para comparar e gravar. */
export interface ApostilaDaImportacao {
  /** Nome do .md, para as recusas e o relatório. */
  arquivo: string;
  /** `<subtópico>-INICIANTE` ou `<subtópico>-AVANCADO`. */
  codigo: string;
  subtopicoCodigo: string;
  trilha: TrilhaApostila;
  /** O Markdown exato do arquivo, sem o BOM. */
  corpoMd: string;
}

/** Um arquivo recusado: o nome e o motivo (CONTEUDO-01, CONTEUDO-02). */
export interface ArquivoRecusado {
  arquivo: string;
  motivo: string;
}

const TRILHA_DO_PREFIXO: Readonly<Record<string, TrilhaApostila>> = { Iniciante: 'iniciante', Canonica: 'avancado' };
const NOME_DA_APOSTILA = /^Apostila_(Iniciante|Canonica)_Kofi_(.+)\.md$/;

/** O código da apostila: o subtópico e a trilha (CONTEUDO-09). */
export function codigoDaApostila(subtopico: string, trilha: TrilhaApostila): string {
  return `${subtopico}-${trilha === 'iniciante' ? 'INICIANTE' : 'AVANCADO'}`;
}

/** A trilha e o subtópico pelo nome do arquivo, ou nulo quando o nome foge do padrão (CONTEUDO-03). */
function lerNome(nome: string): { trilha: TrilhaApostila; subtopico: string } | null {
  const partes = NOME_DA_APOSTILA.exec(nome);
  const trilha = partes?.[1] === undefined ? undefined : TRILHA_DO_PREFIXO[partes[1]];
  const subtopico = partes?.[2];
  return trilha && subtopico ? { trilha, subtopico } : null;
}

/** Separa os arquivos válidos dos recusados, cada recusado com o motivo (CONTEUDO-01, CONTEUDO-03). */
export function validarApostilas(arquivos: readonly ArquivoMd[]): { validas: ApostilaDaImportacao[]; recusadas: ArquivoRecusado[] } {
  const validas: ApostilaDaImportacao[] = [];
  const recusadas: ArquivoRecusado[] = [];
  for (const { nome, conteudo } of arquivos) {
    const lido = lerNome(nome);
    if (!lido) {
      recusadas.push({ arquivo: nome, motivo: 'Nome fora do padrão' });
      continue;
    }
    validas.push({
      arquivo: nome,
      codigo: codigoDaApostila(lido.subtopico, lido.trilha),
      subtopicoCodigo: lido.subtopico,
      trilha: lido.trilha,
      corpoMd: conteudo.startsWith('\uFEFF') ? conteudo.slice(1) : conteudo,
    });
  }
  return { validas, recusadas };
}

export interface AnaliseApostilas {
  novas: ApostilaDaImportacao[];
  alteradas: ApostilaDaImportacao[];
  iguais: number;
  /** Novas e alteradas de cada trilha. */
  porTrilha: Record<TrilhaApostila, number>;
}

/**
 * Compara as válidas com as apostilas do concurso pelo código (CONTEUDO-01): sem apostila, é nova; com o
 * Markdown diferente, alterada; com o mesmo Markdown, igual.
 */
export function analisarApostilas(validas: readonly ApostilaDaImportacao[], existentes: ReadonlyMap<string, string>): AnaliseApostilas {
  const analise: AnaliseApostilas = { novas: [], alteradas: [], iguais: 0, porTrilha: { iniciante: 0, avancado: 0 } };
  for (const apostila of validas) {
    const corpoAtual = existentes.get(apostila.codigo);
    if (corpoAtual === apostila.corpoMd) {
      analise.iguais += 1;
      continue;
    }
    (corpoAtual === undefined ? analise.novas : analise.alteradas).push(apostila);
    analise.porTrilha[apostila.trilha] += 1;
  }
  return analise;
}
