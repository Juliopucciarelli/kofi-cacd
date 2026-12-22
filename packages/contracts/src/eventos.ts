/** Lista fechada de eventos de produto. Cada feature acrescenta os seus nomes. */
export const EVENTOS_PRODUTO = ['conta_criada'] as const;

export type NomeEventoProduto = (typeof EVENTOS_PRODUTO)[number];
