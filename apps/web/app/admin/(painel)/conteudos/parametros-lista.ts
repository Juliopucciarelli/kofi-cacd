import { StatusApostila, TrilhaApostila } from '@kofi/contracts';
import { createLoader, createSerializer, parseAsInteger, parseAsString, parseAsStringLiteral } from 'nuqs/server';

/** O que a URL de /admin/conteudos guarda: o concurso, a página, a trilha, o status, a frente e a busca (CONTEUDO-16, CONTEUDO-17, ADMIMP-15). */
export const PARAMETROS_LISTA = {
  concurso: parseAsString,
  pagina: parseAsInteger,
  trilha: parseAsStringLiteral(TrilhaApostila.options),
  status: parseAsStringLiteral(StatusApostila.options),
  frente: parseAsString,
  q: parseAsString,
};

/** Lê a URL na página do servidor; valor que não é do tipo vira null. */
export const lerParametrosLista = createLoader(PARAMETROS_LISTA);

/** O endereço da lista com os parâmetros dados, para os links da paginação. */
export const enderecoDaLista = createSerializer(PARAMETROS_LISTA);
