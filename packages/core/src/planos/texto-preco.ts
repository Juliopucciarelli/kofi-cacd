import { formatarMoeda } from '../formatacao/moeda.js';

interface Precos {
  precoCentavos: number;
  precoPixCentavos: number;
}

/** O preço no cartão do Passaporte: o valor em destaque e, com desconto no Pix, o complemento abaixo (CHECKOUT-12, CHECKOUT-13). */
export function textoDoPrecoNoCartao({ precoCentavos, precoPixCentavos }: Precos): { destaque: string; complemento: string | null } {
  if (precoPixCentavos === precoCentavos) return { destaque: `${formatarMoeda(precoCentavos)} no Pix ou no cartão, em até 12x`, complemento: null };
  return { destaque: `${formatarMoeda(precoPixCentavos)} no Pix`, complemento: `ou ${formatarMoeda(precoCentavos)} no cartão, em até 12x` };
}

/** A linha de preço do passo de aceite (CHECKOUT-22). */
export function textoDoPrecoEmLinha({ precoCentavos, precoPixCentavos }: Precos): string {
  if (precoPixCentavos === precoCentavos) return `${formatarMoeda(precoCentavos)} no Pix ou no cartão, em até 12x`;
  return `${formatarMoeda(precoPixCentavos)} no Pix ou ${formatarMoeda(precoCentavos)} no cartão, em até 12x`;
}
