import {
  type ChaveCota,
  type DecisaoFinal,
  ErroDominio,
  type LicencasDoAluno,
  limiteDaCota,
  type MotivoRecusa,
  podeAcessar,
  RESERVA_IA_SEG,
  type Recurso,
} from '@kofi/core';
import {
  apagarReserva,
  comLocksDasCotas,
  confirmarReserva,
  gravarConsumo,
  lerConfiguracao,
  lerConsumo,
  listarLicencasAtivas,
  type TransacaoCota,
} from '@kofi/db';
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

/** Recursos que chamam a IA: entram na cota como reserva e só contam depois do sucesso (ACESSO-31). */
export type RecursoDeIa = Extract<Recurso, { tipo: 'idiomas_teste_nivel' | 'idiomas_rodada' | 'discursiva_correcao' }>;

export interface Reserva {
  /** Depois do sucesso da IA. Lança `sem_acesso` se a reserva venceu e a cota encheu: descarte o resultado. */
  confirmar(): Promise<void>;
  /** No `catch` da chamada de IA: devolve a vaga sem contar o item (ACESSO-33). */
  liberar(): Promise<void>;
}

interface CotaDoItem {
  chave: ChaveCota;
  recursoId: string;
  limite: number;
}

interface ItemDecidido {
  recurso: Recurso;
  final: DecisaoFinal;
  licencas: LicencasDoAluno;
  /** Presente quando o item passou pela cota Free. */
  cota?: CotaDoItem;
  /** Linha gravada em consumo_free por este pedido. */
  idGravado?: string | null;
}

const lockDo = (usuarioId: string, item: ItemDecidido) => ({ usuarioId, concursoId: item.recurso.concursoId, chave: (item.cota as CotaDoItem).chave });

async function lerLimite(chave: ChaveCota, concursoId: string): Promise<number> {
  const fonte = limiteDaCota(chave);
  return typeof fonte === 'number' ? fonte : lerConfiguracao(fonte, concursoId);
}

/** Decide o item da cota com o consumo lido sob lock e grava quando ele conta. */
async function decidirNaCota(tx: TransacaoCota, usuarioId: string, item: ItemDecidido, reservadoAte: Date | null, agora: Date): Promise<void> {
  const { recurso, licencas } = item;
  const { concursoId } = recurso;
  const { chave, recursoId, limite } = item.cota as CotaDoItem;
  const consumo = await lerConsumo(tx, { usuarioId, concursoId, chave, recursoId, agora });
  item.final = podeAcessar({ licencas, recurso, consumo: { ...consumo, limite } });
  if (item.final.permitido && item.final.contar) item.idGravado = await gravarConsumo(tx, { usuarioId, concursoId, chave, recursoId, reservadoAte });
}

/**
 * Decide os itens na ordem do lote. Toda a cota do lote é lida e gravada numa transação com os locks
 * das cotas envolvidas (ACESSO-36); cada leitura já vê o que o item anterior gravou (ACESSO-42).
 */
async function decidirLote(usuarioId: string, recursos: Recurso[], agora: Date, reservadoAte: Date | null): Promise<ItemDecidido[]> {
  const licencas = new Map<string, LicencasDoAluno>();
  for (const concursoId of new Set(recursos.map((recurso) => recurso.concursoId))) {
    licencas.set(concursoId, await listarLicencasAtivas(usuarioId, concursoId, agora));
  }

  const itens: ItemDecidido[] = [];
  for (const recurso of recursos) {
    const doAluno = licencas.get(recurso.concursoId) as LicencasDoAluno;
    const primeira = podeAcessar({ licencas: doAluno, recurso });
    if (!('precisaConsumo' in primeira)) {
      itens.push({ recurso, final: primeira, licencas: doAluno });
      continue;
    }
    const { chave, recursoId } = primeira.precisaConsumo;
    const limite = await lerLimite(chave, recurso.concursoId);
    // Provisória até a decisão sob lock.
    itens.push({ recurso, final: { permitido: false, motivo: 'cota_free_esgotada' }, licencas: doAluno, cota: { chave, recursoId, limite } });
  }

  const daCota = itens.filter((item) => item.cota);
  if (daCota.length > 0) {
    await comLocksDasCotas(daCota.map((item) => lockDo(usuarioId, item)), async (tx) => {
      for (const item of daCota) await decidirNaCota(tx, usuarioId, item, reservadoAte, agora);
    });
  }
  return itens;
}

/** Um só `acesso_recusado` por pedido, fora da transação: a falha do evento não muda a recusa (ACESSO-39, ACESSO-40). */
async function registrarRecusa(usuarioId: string, trancados: ResultadoLote['trancados']): Promise<void> {
  const [primeiro] = trancados;
  if (!primeiro) return;
  await registrarEvento('acesso_recusado', {
    usuarioId,
    concursoId: primeiro.recurso.concursoId,
    pontoBloqueio: primeiro.recurso.tipo,
    metadados: { motivo: primeiro.motivo, trancados: trancados.length },
  });
}

function erroDeRecusa(recurso: Recurso, motivo: MotivoRecusa): ErroDominio {
  return new ErroDominio('sem_acesso', { motivo, ponto: recurso.tipo });
}

/** Recusa de um item só: grava o evento e lança. */
async function recusar(usuarioId: string, recurso: Recurso, motivo: MotivoRecusa): Promise<never> {
  await registrarRecusa(usuarioId, [{ recurso, motivo }]);
  throw erroDeRecusa(recurso, motivo);
}

/**
 * Decide um lote na ordem dele, sem lançar (ACESSO-42): libera e conta os itens que cabem na cota e
 * devolve os demais como trancados, com um só evento de recusa para o lote.
 */
export async function garantirAcessoLote({ usuarioId, recursos, agora = new Date() }: PedidoLote): Promise<ResultadoLote> {
  const resultado: ResultadoLote = { liberados: [], trancados: [] };
  for (const { recurso, final } of await decidirLote(usuarioId, recursos, agora, null)) {
    if (final.permitido) resultado.liberados.push(recurso);
    else resultado.trancados.push({ recurso, motivo: final.motivo });
  }
  await registrarRecusa(usuarioId, resultado.trancados);
  return resultado;
}

/**
 * Libera o recurso ou lança `ErroDominio('sem_acesso', { motivo, ponto })` (ACESSO-38). Chame antes
 * de entregar qualquer campo do item. É o lote de um item: a regra mora em `garantirAcessoLote`.
 */
export async function garantirAcesso({ usuarioId, recurso, agora }: PedidoAcesso): Promise<void> {
  const [trancado] = (await garantirAcessoLote({ usuarioId, recursos: [recurso], agora })).trancados;
  if (trancado) throw erroDeRecusa(recurso, trancado.motivo);
}

/**
 * Antes da chamada de IA: decide como `garantirAcesso` e, quando o item gasta a cota Free, grava-o
 * como reserva por `RESERVA_IA_SEG` (ACESSO-31). Devolve `null` quando nada precisa ser confirmado:
 * uma licença cobre o módulo ou o item já está contado. Use o id que a feature de IA reusa no retry.
 */
export async function reservarCota({ usuarioId, recurso, agora = new Date() }: PedidoAcesso & { recurso: RecursoDeIa }): Promise<Reserva | null> {
  const reservadoAte = new Date(agora.getTime() + RESERVA_IA_SEG * 1000);
  const [item] = (await decidirLote(usuarioId, [recurso], agora, reservadoAte)) as [ItemDecidido];
  if (!item.final.permitido) return recusar(usuarioId, recurso, item.final.motivo);
  const id = item.idGravado;
  if (!id) return null;

  return {
    async confirmar() {
      const momento = new Date();
      await comLocksDasCotas([lockDo(usuarioId, item)], async (tx) => {
        if (await confirmarReserva(tx, id, momento)) return;
        // A reserva venceu: conta de novo e confirma só se ainda houver vaga.
        await decidirNaCota(tx, usuarioId, item, null, momento);
      });
      if (!item.final.permitido) await recusar(usuarioId, recurso, item.final.motivo);
    },
    liberar: () => apagarReserva(id),
  };
}
