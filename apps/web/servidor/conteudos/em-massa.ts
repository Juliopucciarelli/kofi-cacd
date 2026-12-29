import type { AcaoEmMassaReq, ExclusaoApostilasRes, MoverReq, MovimentoRes } from '@kofi/contracts';
import { excluirApostilas, moverApostilas } from '@kofi/db';

/** O Admin da sessão e o IP do pedido, para a auditoria (ARVORE-52). */
type Ator = { id: string; ip: string | null };

/** Exclui as apostilas marcadas que nenhum aluno leu e recusa as lidas, com o resumo (ARVORE-50). */
export function excluirApostilasDoAdmin(pedido: AcaoEmMassaReq, ator: Ator): Promise<ExclusaoApostilasRes> {
  return excluirApostilas(pedido, ator);
}

/** Leva as apostilas marcadas para o subtópico escolhido, com o código novo, e recusa as que colidem (ARVORE-51). */
export function moverApostilasDoAdmin(pedido: MoverReq, ator: Ator): Promise<MovimentoRes> {
  return moverApostilas(pedido, ator);
}
