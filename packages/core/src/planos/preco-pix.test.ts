import { describe, expect, it } from 'vitest';
import { formatarMoeda } from '../formatacao/moeda.ts';
import { calcularPrecoPix } from './preco-pix.ts';

describe('calcularPrecoPix', () => {
  it('PLANOS-03 R$ 1.078,80 com 7,25% de desconto dá R$ 1.000,59', () => {
    expect(calcularPrecoPix(107_880, 725)).toBe(100_059);
    expect(formatarMoeda(calcularPrecoPix(107_880, 725))).toBe('R$ 1.000,59');
  });

  it('PLANOS-03 arredonda ao centavo mais próximo, com meio centavo para cima', () => {
    // 1.001 × 0,95 = 950,95 → 951; 1.000 × 0,95 = 950 exato; 10 × 0,95 = 9,5 → 10; 3 × 0,5 = 1,5 → 2; 33 × 0,9999 = 32,9967 → 33.
    expect([calcularPrecoPix(1001, 500), calcularPrecoPix(1000, 500), calcularPrecoPix(10, 500), calcularPrecoPix(3, 5000), calcularPrecoPix(33, 1)]).toEqual([951, 950, 10, 2, 33]);
  });

  it('PLANOS-03 sem desconto o Pix é o preço cheio', () => {
    expect([calcularPrecoPix(100_000, 0), calcularPrecoPix(126_000, 0)]).toEqual([100_000, 126_000]);
  });

  it('PLANOS-03 nas bordas aceitas (R$ 0,01 a R$ 100.000,00 e 0% a 50%) o Pix fica entre R$ 0,01 e o preço cheio', () => {
    const precos = [1, 2, 3, 99, 100_000, 9_999_999, 10_000_000];
    const descontos = [0, 1, 725, 4999, 5000];
    for (const preco of precos) {
      for (const desconto of descontos) {
        const pix = calcularPrecoPix(preco, desconto);
        expect(Number.isInteger(pix) && pix >= 1 && pix <= preco).toBe(true);
      }
    }
    expect([calcularPrecoPix(1, 5000), calcularPrecoPix(10_000_000, 5000)]).toEqual([1, 5_000_000]);
  });
});

describe('formatarMoeda', () => {
  it('PLANOS-03 escreve centavos em reais com milhar e vírgula', () => {
    expect([formatarMoeda(1), formatarMoeda(100_000), formatarMoeda(10_000_000)]).toEqual(['R$ 0,01', 'R$ 1.000,00', 'R$ 100.000,00']);
  });
});
