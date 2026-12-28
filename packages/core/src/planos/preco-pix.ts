/** 100% em pontos-base: o desconto do Pix trafega e é gravado em pontos-base inteiros (7,25% = 725). */
const CEM_POR_CENTO = 10_000;

/**
 * O preço do Pix: preço cheio × (1 − desconto), arredondado ao centavo mais próximo, com meio centavo para cima
 * (PLANOS-03, AD-019). Só inteiros, para não haver erro de ponto flutuante no dinheiro.
 */
export function calcularPrecoPix(precoCentavos: number, descontoPontosBase: number): number {
  return Math.floor((precoCentavos * (CEM_POR_CENTO - descontoPontosBase) + CEM_POR_CENTO / 2) / CEM_POR_CENTO);
}
