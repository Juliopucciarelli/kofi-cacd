const REAIS = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

/** Centavos em reais, como `R$ 1.000,59`, com espaço comum depois do `R$`. */
export function formatarMoeda(centavos: number): string {
  return REAIS.format(centavos / 100).replace(/\s/u, ' ');
}
