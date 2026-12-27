import type { CodigoErro } from '../erros.js';

const PALAVRAS_POR_MINUTO = 200;
const MULTIPLO_DA_DURACAO = 5;

/**
 * A duração estimada (Q3, Assumptions): as palavras são os trechos separados por espaço em branco no
 * Markdown inteiro, título incluído; palavras ÷ 200, para cima no múltiplo de 5, com mínimo de 5 minutos.
 */
export function duracaoPelasPalavras(corpoMd: string): number {
  const palavras = corpoMd.split(/\s+/).filter((trecho) => trecho !== '').length;
  return Math.max(MULTIPLO_DA_DURACAO, Math.ceil(palavras / PALAVRAS_POR_MINUTO / MULTIPLO_DA_DURACAO) * MULTIPLO_DA_DURACAO);
}

/** O código de erro de cada recusa do Markdown, para a criação e a edição pelo Admin (CONTEUDO-18, CONTEUDO-19). */
export const CODIGO_DA_RECUSA = {
  'Arquivo fora do UTF-8': 'apostila_fora_utf8',
  'Caractere nulo no texto': 'apostila_caractere_nulo',
  'Sem título (# ) na primeira linha': 'apostila_sem_titulo',
} as const satisfies Record<string, CodigoErro>;

type MotivoApostila = keyof typeof CODIGO_DA_RECUSA;

/**
 * A recusa do texto em si, que vale também na edição (Q16): o texto chega já decodificado como UTF-8, e um
 * byte inválido vira U+FFFD, então esse caractere marca um arquivo fora do UTF-8; e o caractere nulo.
 */
export function recusaDoTexto(conteudo: string): MotivoApostila | null {
  if (conteudo.includes('\uFFFD')) return 'Arquivo fora do UTF-8';
  if (conteudo.includes('\u0000')) return 'Caractere nulo no texto';
  return null;
}

/**
 * Lê o Markdown de uma apostila (CONTEUDO-05, CONTEUDO-06): confere o texto, tira o BOM do UTF-8 e tira o
 * título da primeira linha "# ", de qualquer tamanho (Q18).
 */
export function lerApostila(conteudo: string): { titulo: string; corpoMd: string; duracaoMin: number } | { motivo: MotivoApostila } {
  const recusa = recusaDoTexto(conteudo);
  if (recusa) return { motivo: recusa };
  const corpoMd = conteudo.startsWith('\uFEFF') ? conteudo.slice(1) : conteudo;
  const primeiraLinha = corpoMd.split(/\r?\n/, 1)[0] ?? '';
  const titulo = primeiraLinha.startsWith('# ') ? primeiraLinha.slice(2).trim() : '';
  if (titulo === '') return { motivo: 'Sem título (# ) na primeira linha' };
  // O título não tem limite de tamanho (Q18).
  return { titulo, corpoMd, duracaoMin: duracaoPelasPalavras(corpoMd) };
}
