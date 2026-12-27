import { ApostilaRes, CriarApostilaReq, ListaApostilasReq, ListaApostilasRes } from '@kofi/contracts';
import { criarApostilaDoAdmin } from '../../../../../servidor/conteudos/apostilas';
import { listarApostilasDoAdmin } from '../../../../../servidor/conteudos/lista-apostilas';
import { rotaAdmin } from '../../../../../servidor/rotas/rota';

/** A lista de apostilas do concurso, com página, trilha, status e busca (CONTEUDO-16, CONTEUDO-17). */
export const GET = rotaAdmin({
  entrada: ListaApostilasReq,
  saida: ListaApostilasRes,
  executar: ({ entrada }) => listarApostilasDoAdmin(entrada),
});

/** Cria uma apostila com o subtópico, a trilha e o Markdown (CONTEUDO-18, CONTEUDO-23). */
export const POST = rotaAdmin({
  entrada: CriarApostilaReq,
  saida: ApostilaRes,
  executar: ({ entrada, sessao, ip }) => criarApostilaDoAdmin(entrada, { id: sessao.usuarioId, ip }),
});
