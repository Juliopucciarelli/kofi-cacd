export interface Alternativa {
  letra: string;
  texto: string;
}

const letraDaPosicao = (posicao: number) => String.fromCharCode(65 + posicao);
const LINHA_DE_ALTERNATIVA = /^([A-Z])\) (.*)$/;

/**
 * As alternativas de uma questão de múltipla escolha: uma por linha, começando por `A) `, `B) ` e assim
 * por diante, 4 ou 5, de A em sequência; linhas vazias entre elas são ignoradas (IMPQ-13). Devolve o
 * motivo da recusa quando o texto não segue o formato.
 */
export function lerAlternativas(texto: string): Alternativa[] | string {
  const linhas = texto
    .split(/\r?\n/)
    .map((linha) => linha.trim())
    .filter(Boolean);
  if (linhas.length === 0) return 'Múltipla escolha sem alternativas';
  const alternativas: Alternativa[] = [];
  for (const [posicao, linha] of linhas.entries()) {
    const lida = LINHA_DE_ALTERNATIVA.exec(linha);
    if (!lida) return 'Alternativa fora do formato "A) texto"';
    if (lida[1] !== letraDaPosicao(posicao)) return 'Letras fora da sequência a partir de A';
    alternativas.push({ letra: lida[1] ?? '', texto: (lida[2] ?? '').trim() });
  }
  if (alternativas.length < 4 || alternativas.length > 5) return 'De 4 a 5 alternativas';
  return alternativas;
}
