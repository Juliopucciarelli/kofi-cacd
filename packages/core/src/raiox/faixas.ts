/** Faixa de incidência de um subtópico, vinda do CSV do Raio X (AD-014). */
export type Faixa = 'A' | 'B' | 'C' | 'D';

export const FAIXAS: readonly Faixa[] = ['A', 'B', 'C', 'D'];

/** Nome de cada faixa na tela (ARVORE-19, AD-014). */
export const ROTULOS_FAIXA: Readonly<Record<Faixa, string>> = {
  A: 'Muito Alta',
  B: 'Alta',
  C: 'Média',
  D: 'Complementar',
};
