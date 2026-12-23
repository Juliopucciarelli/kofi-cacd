import { CONFIG_DO_LIMITE, type DecisaoFinal, ErroDominio, podeAcessar, type Recurso } from '@kofi/core';
import { comLockDeCota, gravarConsumo, lerConfiguracao, lerConsumo, listarLicencasAtivas } from '@kofi/db';
import { registrarEvento } from '../eventos/registrar-evento';

export interface PedidoAcesso {
  usuarioId: string;
  recurso: Recurso;
  agora?: Date;
}

/**
 * Libera o recurso ou lança `ErroDominio('sem_acesso', { motivo, ponto })` (ACESSO-38). Chame antes
 * de entregar qualquer campo do item. Na cota Free, conta e grava sob lock (ACESSO-19, ACESSO-36).
 */
export async function garantirAcesso({ usuarioId, recurso, agora = new Date() }: PedidoAcesso): Promise<void> {
  const { concursoId } = recurso;
  const licencas = await listarLicencasAtivas(usuarioId, concursoId, agora);
  const primeira = podeAcessar({ licencas, recurso });
  let decisao: DecisaoFinal;
  if ('precisaConsumo' in primeira) {
    const { chave, recursoId } = primeira.precisaConsumo;
    const limite = await lerConfiguracao(CONFIG_DO_LIMITE[chave], concursoId);
    decisao = await comLockDeCota({ usuarioId, concursoId, chave }, async (tx) => {
      const consumo = await lerConsumo(tx, { usuarioId, concursoId, chave, recursoId });
      const final = podeAcessar({ licencas, recurso, consumo: { ...consumo, limite } });
      if (final.permitido && final.contar) await gravarConsumo(tx, { usuarioId, concursoId, chave, recursoId });
      return final;
    });
  } else {
    decisao = primeira;
  }
  if (decisao.permitido) return;

  // Fora da transação: uma falha do evento não muda a recusa (ACESSO-40).
  await registrarEvento('acesso_recusado', {
    usuarioId,
    concursoId,
    pontoBloqueio: recurso.tipo,
    metadados: { motivo: decisao.motivo },
  });
  throw new ErroDominio('sem_acesso', { motivo: decisao.motivo, ponto: recurso.tipo });
}
