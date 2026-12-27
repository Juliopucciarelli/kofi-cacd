/** Tamanho máximo do título, o da coluna `conteudos.titulo` (CONTEUDO-06). */
const MAXIMO_TITULO = 300;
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

/**
 * Lê o Markdown de uma apostila (CONTEUDO-05, CONTEUDO-06): tira o BOM do UTF-8 e tira o título da primeira
 * linha "# ". O texto chega já decodificado como UTF-8: um byte inválido vira U+FFFD, então a presença desse
 * caractere marca um arquivo fora do UTF-8.
 */
export function lerApostila(conteudo: string): { titulo: string; corpoMd: string; duracaoMin: number } | { motivo: string } {
  if (conteudo.includes('\uFFFD')) return { motivo: 'Arquivo fora do UTF-8' };
  if (conteudo.includes('\u0000')) return { motivo: 'Caractere nulo no texto' };
  const corpoMd = conteudo.startsWith('\uFEFF') ? conteudo.slice(1) : conteudo;
  const primeiraLinha = corpoMd.split(/\r?\n/, 1)[0] ?? '';
  const titulo = primeiraLinha.startsWith('# ') ? primeiraLinha.slice(2).trim() : '';
  if (titulo === '') return { motivo: 'Sem título (# ) na primeira linha' };
  // Conta caracteres como o varchar do Postgres, não unidades UTF-16.
  if ([...titulo].length > MAXIMO_TITULO) return { motivo: 'Título com mais de 300 caracteres' };
  return { titulo, corpoMd, duracaoMin: duracaoPelasPalavras(corpoMd) };
}
