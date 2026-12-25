/** Uma linha recusada: o número da linha no arquivo, a coluna e o motivo (ARVORE-02, IMPQ-02). Nunca o valor da célula. */
export interface LinhaRecusada {
  linha: number;
  coluna: string;
  motivo: string;
}
