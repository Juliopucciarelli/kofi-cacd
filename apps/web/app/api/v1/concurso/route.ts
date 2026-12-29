import { ConcursoEscolhidoRes, EscolherConcursoReq } from '@kofi/contracts';
import { gravarEscolhaDoConcurso } from '../../../../servidor/concurso/concurso-do-aluno';
import { rotaAluno } from '../../../../servidor/rotas/rota';

/** Grava o concurso que o aluno escolheu em `/concurso`, uma vez só (CHECKOUT-03, CHECKOUT-06, CHECKOUT-26). */
export const POST = rotaAluno({
  entrada: EscolherConcursoReq,
  saida: ConcursoEscolhidoRes,
  executar: ({ entrada, sessao }) => gravarEscolhaDoConcurso(sessao.usuarioId, entrada.concursoId),
});
