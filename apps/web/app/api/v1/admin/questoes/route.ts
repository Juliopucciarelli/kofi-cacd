import { ListaQuestoesReq, ListaQuestoesRes } from '@kofi/contracts';
import { listarQuestoesDoAdmin } from '../../../../../servidor/questoes/lista-questoes';
import { rotaAdmin } from '../../../../../servidor/rotas/rota';

/** Uma página da lista de questões do concurso, com os filtros (ARVORE-40). */
export const GET = rotaAdmin({
  entrada: ListaQuestoesReq,
  saida: ListaQuestoesRes,
  executar: ({ entrada }) => listarQuestoesDoAdmin(entrada),
});
