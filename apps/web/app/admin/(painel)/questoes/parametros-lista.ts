import { SituacaoQuestao, TipoQuestao } from '@kofi/contracts';
import { createLoader, createSerializer, parseAsInteger, parseAsString, parseAsStringLiteral } from 'nuqs/server';

/** O que a URL de /admin/questoes guarda: o concurso, a página, a frente, o tipo, a situação e a busca (ARVORE-40). */
export const PARAMETROS_LISTA_QUESTOES = {
  concurso: parseAsString,
  pagina: parseAsInteger,
  frente: parseAsString,
  tipo: parseAsStringLiteral(TipoQuestao.options),
  situacao: parseAsStringLiteral(SituacaoQuestao.options),
  q: parseAsString,
};

/** Lê a URL na página do servidor; valor que não é do tipo vira null. */
export const lerParametrosListaQuestoes = createLoader(PARAMETROS_LISTA_QUESTOES);

/** O endereço da lista com os parâmetros dados, para os links da paginação. */
export const enderecoDaListaQuestoes = createSerializer(PARAMETROS_LISTA_QUESTOES);
