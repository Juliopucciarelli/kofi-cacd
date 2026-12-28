import { BuscaSubtopicosReq, SubtopicosRes } from '@kofi/contracts';
import { buscarSubtopicosDoAdmin } from '../../../../../../servidor/conteudos/subtopicos';
import { rotaAdmin } from '../../../../../../servidor/rotas/rota';

/** A autossugestão do subtópico da "Nova apostila", só do Admin (ADMIMP-11, ADMIMP-14). */
export const GET = rotaAdmin({
  entrada: BuscaSubtopicosReq,
  saida: SubtopicosRes,
  executar: ({ entrada }) => buscarSubtopicosDoAdmin(entrada),
});
