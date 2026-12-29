import type { AcaoEmMassaReq, ExclusaoQuestoesRes, MoverReq, MovimentoRes } from '@kofi/contracts';
import { excluirQuestoes, moverQuestoes } from '@kofi/db';

/** O Admin da sessão e o IP do pedido, para a auditoria (ARVORE-48). */
type Ator = { id: string; ip: string | null };

/** Apaga as questões marcadas sem uso e desativa as em uso, com o resumo (ARVORE-44). */
export function excluirQuestoesDoAdmin(pedido: AcaoEmMassaReq, ator: Ator): Promise<ExclusaoQuestoesRes> {
  return excluirQuestoes(pedido, ator);
}

/** Troca os subtópicos das questões marcadas pelo escolhido, como principal, com o resumo (ARVORE-46). */
export function moverQuestoesDoAdmin(pedido: MoverReq, ator: Ator): Promise<MovimentoRes> {
  return moverQuestoes(pedido, ator);
}
