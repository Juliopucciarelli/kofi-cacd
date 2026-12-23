/** Lista fechada de eventos de produto. Cada feature acrescenta os seus nomes. */
export const EVENTOS_PRODUTO = ['conta_criada', 'acesso_recusado'] as const;

export type NomeEventoProduto = (typeof EVENTOS_PRODUTO)[number];
