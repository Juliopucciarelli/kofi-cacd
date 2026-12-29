import type { AcaoEmMassaReq, ExclusaoQuestoesRes } from '@kofi/contracts';
import { excluirQuestoes } from '@kofi/db';

/** O Admin da sessão e o IP do pedido, para a auditoria (ARVORE-48). */
type Ator = { id: string; ip: string | null };

/** Apaga as questões marcadas sem uso e desativa as em uso, com o resumo (ARVORE-44). */
export function excluirQuestoesDoAdmin(pedido: AcaoEmMassaReq, ator: Ator): Promise<ExclusaoQuestoesRes> {
  return excluirQuestoes(pedido, ator);
}
