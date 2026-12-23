import { CONFIG_DO_LIMITE, type DecisaoFinal, ErroDominio, type LicencasDoAluno, type MotivoRecusa, podeAcessar, type Recurso } from '@kofi/core';
import { comLocksDasCotas, gravarConsumo, lerConfiguracao, lerConsumo, listarLicencasAtivas } from '@kofi/db';
import { registrarEvento } from '../eventos/registrar-evento';

export interface PedidoAcesso {
  usuarioId: string;
  recurso: Recurso;
  agora?: Date;
}

export interface PedidoLote {
  usuarioId: string;
  recursos: Recurso[];
  agora?: Date;
}

export interface ResultadoLote {
  liberados: Recurso[];
  /** Itens fora do plano ou da cota: quem chama devolve só o recurso e o motivo, nunca o conteúdo. */
  trancados: { recurso: Recurso; motivo: MotivoRecusa }[];
}

/** As licenças de cada concurso do lote, lidas uma vez. */
async function licencasPorConcurso(usuarioId: string, recursos: Recurso[], agora: Date): Promise<Map<string, LicencasDoAluno>> {
  const mapa = new Map<string, LicencasDoAluno>();
  for (const concursoId of new Set(recursos.map((recurso) => recurso.concursoId))) {
    mapa.set(concursoId, await listarLicencasAtivas(usuarioId, concursoId, agora));
  }
  return mapa;
}

/**
 * Decide um lote na ordem dele, sem lançar (ACESSO-42): libera e conta os itens que cabem na cota e
 * devolve os demais como trancados. Toda a cota do lote é lida e gravada sob lock (ACESSO-36). Com
 * algum trancado, grava um só `acesso_recusado` para o lote (ACESSO-39).
 */
export async function garantirAcessoLote({ usuarioId, recursos, agora = new Date() }: PedidoLote): Promise<ResultadoLote> {
  const licencas = await licencasPorConcurso(usuarioId, recursos, agora);
  const licencasDe = (recurso: Recurso) => licencas.get(recurso.concursoId) as LicencasDoAluno;
  const primeiras = recursos.map((recurso) => podeAcessar({ licencas: licencasDe(recurso), recurso }));

  const cotas = primeiras.flatMap((decisao, i) =>
    'precisaConsumo' in decisao ? [{ usuarioId, concursoId: (recursos[i] as Recurso).concursoId, chave: decisao.precisaConsumo.chave }] : [],
  );
  const limites = new Map<string, number>();
  for (const { concursoId, chave } of cotas) {
    const chaveLimite = `${concursoId}|${chave}`;
    if (!limites.has(chaveLimite)) limites.set(chaveLimite, await lerConfiguracao(CONFIG_DO_LIMITE[chave], concursoId));
  }

  // Sem cota no lote, toda primeira decisão já é final.
  const finais =
    cotas.length === 0
      ? (primeiras as DecisaoFinal[])
      : await comLocksDasCotas(cotas, async (tx) => {
          const lista: DecisaoFinal[] = [];
          // Um item por vez, na ordem do lote: cada leitura já vê o que o item anterior gravou.
          for (const [i, decisao] of primeiras.entries()) {
            if (!('precisaConsumo' in decisao)) {
              lista.push(decisao);
              continue;
            }
            const recurso = recursos[i] as Recurso;
            const { concursoId } = recurso;
            const { chave, recursoId } = decisao.precisaConsumo;
            const consumo = await lerConsumo(tx, { usuarioId, concursoId, chave, recursoId });
            const limite = limites.get(`${concursoId}|${chave}`) as number;
            const final = podeAcessar({ licencas: licencasDe(recurso), recurso, consumo: { ...consumo, limite } });
            if (final.permitido && final.contar) await gravarConsumo(tx, { usuarioId, concursoId, chave, recursoId });
            lista.push(final);
          }
          return lista;
        });

  const resultado: ResultadoLote = { liberados: [], trancados: [] };
  for (const [i, final] of finais.entries()) {
    const recurso = recursos[i] as Recurso;
    if (final.permitido) resultado.liberados.push(recurso);
    else resultado.trancados.push({ recurso, motivo: final.motivo });
  }

  const [primeiro] = resultado.trancados;
  if (primeiro) {
    // Fora da transação: uma falha do evento não muda a recusa (ACESSO-40).
    await registrarEvento('acesso_recusado', {
      usuarioId,
      concursoId: primeiro.recurso.concursoId,
      pontoBloqueio: primeiro.recurso.tipo,
      metadados: { motivo: primeiro.motivo, trancados: resultado.trancados.length },
    });
  }
  return resultado;
}

/**
 * Libera o recurso ou lança `ErroDominio('sem_acesso', { motivo, ponto })` (ACESSO-38). Chame antes
 * de entregar qualquer campo do item. É o lote de um item: a regra mora em `garantirAcessoLote`.
 */
export async function garantirAcesso({ usuarioId, recurso, agora }: PedidoAcesso): Promise<void> {
  const { trancados } = await garantirAcessoLote({ usuarioId, recursos: [recurso], agora });
  const [trancado] = trancados;
  if (trancado) throw new ErroDominio('sem_acesso', { motivo: trancado.motivo, ponto: recurso.tipo });
}
