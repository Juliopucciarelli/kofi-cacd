import { ApostilaExcluidaRes, ApostilaRes, EditarApostilaReq } from '@kofi/contracts';
import { editarApostilaDoAdmin, excluirApostilaDoAdmin, lerApostilaDoAdmin } from '../../../../../../servidor/conteudos/apostilas';
import { rotaAdmin } from '../../../../../../servidor/rotas/rota';

/** Uma apostila inteira, com o Markdown e o subtópico (CONTEUDO-19). */
export const GET = rotaAdmin({
  saida: ApostilaRes,
  executar: ({ params }) => lerApostilaDoAdmin(String(params.id)),
});

/** Edita título, duração, status e Markdown da apostila (CONTEUDO-19, CONTEUDO-23). */
export const PATCH = rotaAdmin({
  entrada: EditarApostilaReq,
  saida: ApostilaRes,
  executar: ({ params, entrada, sessao, ip }) => editarApostilaDoAdmin(String(params.id), entrada, { id: sessao.usuarioId, ip }),
});

/** Exclui a apostila que nenhum aluno leu (CONTEUDO-20, CONTEUDO-23). */
export const DELETE = rotaAdmin({
  saida: ApostilaExcluidaRes,
  executar: ({ params, sessao, ip }) => excluirApostilaDoAdmin(String(params.id), { id: sessao.usuarioId, ip }),
});
