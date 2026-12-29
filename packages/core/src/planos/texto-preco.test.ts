import { describe, expect, it } from 'vitest';
import { textoDoPrecoEmLinha, textoDoPrecoNoCartao } from './texto-preco.js';

describe('textos de preço', () => {
  it('CHECKOUT-12 com desconto no Pix, o cartão mostra o Pix em destaque e o preço cheio no cartão abaixo', () => {
    expect(textoDoPrecoNoCartao({ precoCentavos: 126_000, precoPixCentavos: 113_400 })).toEqual({
      destaque: 'R$ 1.134,00 no Pix',
      complemento: 'ou R$ 1.260,00 no cartão, em até 12x',
    });
  });

  it('CHECKOUT-13 com desconto 0, o cartão mostra um só valor', () => {
    expect(textoDoPrecoNoCartao({ precoCentavos: 126_000, precoPixCentavos: 126_000 })).toEqual({
      destaque: 'R$ 1.260,00 no Pix ou no cartão, em até 12x',
      complemento: null,
    });
  });

  it('CHECKOUT-22 a linha de preço do aceite junta Pix e cartão, ou mostra um só valor com desconto 0', () => {
    expect(textoDoPrecoEmLinha({ precoCentavos: 126_000, precoPixCentavos: 113_400 })).toBe('R$ 1.134,00 no Pix ou R$ 1.260,00 no cartão, em até 12x');
    expect(textoDoPrecoEmLinha({ precoCentavos: 126_000, precoPixCentavos: 126_000 })).toBe('R$ 1.260,00 no Pix ou no cartão, em até 12x');
  });
});
