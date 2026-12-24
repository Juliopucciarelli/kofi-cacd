/** Fixtures dos testes de componente da tela da árvore (sem banco). */
import { FAIXAS, ROTULOS_FAIXA } from '@kofi/core';

export const CONCURSO_CACD = '01900000-0000-7000-8000-000000000001';

/** O menor CSV que a tela manda para a prévia: uma frente. */
export const CSV_UMA_FRENTE = '"codigo","pai_codigo","nivel_arvore","ordem","nome","faixa_incidencia_ref"\r\n"F1","","1","1","História",""\r\n';

/** A prévia de um arquivo com um assunto novo e nada mais. */
export const PREVIA_VAZIA = {
  tipo: 'previa',
  novos: 1,
  alterados: 0,
  iguais: 0,
  paisDeduzidos: 0,
  ausentes: [],
  porFaixa: FAIXAS.map((faixa) => ({ faixa, rotulo: ROTULOS_FAIXA[faixa], total: 0 })),
  recusadas: [],
};
