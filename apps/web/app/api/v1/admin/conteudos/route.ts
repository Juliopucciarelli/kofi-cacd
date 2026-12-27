import { ListaApostilasReq, ListaApostilasRes } from '@kofi/contracts';
import { listarApostilasDoAdmin } from '../../../../../servidor/conteudos/lista-apostilas';
import { rotaAdmin } from '../../../../../servidor/rotas/rota';

/** A lista de apostilas do concurso, com página, trilha, status e busca (CONTEUDO-16, CONTEUDO-17). */
export const GET = rotaAdmin({
  entrada: ListaApostilasReq,
  saida: ListaApostilasRes,
  executar: ({ entrada }) => listarApostilasDoAdmin(entrada),
});
