import { ApostilaRes, EditarApostilaReq } from '@kofi/contracts';
import { editarApostilaDoAdmin, lerApostilaDoAdmin } from '../../../../../../servidor/conteudos/apostilas';
import { rotaAdmin } from '../../../../../../servidor/rotas/rota';

/** Uma apostila inteira, com o Markdown e o subtópico (CONTEUDO-19). */
export const GET = rotaAdmin({
  saida: ApostilaRes,
  executar: ({ params }) => lerApostilaDoAdmin(String(params.id)),
});

/** Edita título, duração, status e Markdown da apostila (CONTEUDO-19). */
export const PATCH = rotaAdmin({
  entrada: EditarApostilaReq,
  saida: ApostilaRes,
  executar: ({ params, entrada }) => editarApostilaDoAdmin(String(params.id), entrada),
});
