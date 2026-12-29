import type { AcaoEmMassaReq, ExclusaoRaioXRes } from '@kofi/contracts';
import { atualizarAtlas, excluirAssuntos } from '@kofi/db';
import { logger } from '../log';

/** O Admin da sessão e o IP do pedido, para a auditoria (ARVORE-39). */
type Ator = { id: string; ip: string | null };

/**
 * Exclui os nós marcados que nada prende e, com ao menos um excluído, recalcula a `vw_atlas` antes de responder
 * (ARVORE-36, ARVORE-38). O recálculo roda depois do commit, porque o `REFRESH ... CONCURRENTLY` não roda dentro
 * de transação; se ele falhar, os nós já saíram e já foram auditados, então a falha vai para o log e o resumo
 * volta assim mesmo: a `vw_atlas` se acerta no próximo recálculo (review R3).
 */
export async function excluirDoRaioX(pedido: AcaoEmMassaReq, ator: Ator): Promise<ExclusaoRaioXRes> {
  const resumo = await excluirAssuntos(pedido, ator);
  if (resumo.excluidos > 0) {
    try {
      await atualizarAtlas();
    } catch {
      logger.error({ concursoId: pedido.concursoId }, 'vw_atlas não recalculada depois da exclusão em massa');
    }
  }
  return resumo;
}
