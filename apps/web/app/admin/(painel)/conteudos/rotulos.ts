/** Os nomes das trilhas e dos status das apostilas na tela (CONTEUDO-16 a CONTEUDO-19). */
export const TRILHAS = [
  { valor: 'iniciante', rotulo: 'Iniciante' },
  { valor: 'avancado', rotulo: 'Avançada' },
];

export const STATUS = [
  { valor: 'rascunho', rotulo: 'Rascunho' },
  { valor: 'publicado', rotulo: 'Publicado' },
  { valor: 'arquivado', rotulo: 'Arquivado' },
];

export const rotuloDe = (opcoes: { valor: string; rotulo: string }[], valor: string) => opcoes.find((opcao) => opcao.valor === valor)?.rotulo ?? valor;
