import type { NomeEventoProduto } from '@kofi/contracts';
import { obterPrisma } from '../cliente.js';

export interface EventoProduto {
  nome: NomeEventoProduto;
  usuarioId?: string | null;
  concursoId?: string | null;
  /** Onde o aluno foi barrado (REQ-011, ACESSO-39). */
  pontoBloqueio?: string | null;
  metadados?: Record<string, unknown>;
}

/** Grava uma linha em eventos_produto com o cliente global, fora de qualquer transação. */
export async function inserirEventoProduto(evento: EventoProduto): Promise<void> {
  await obterPrisma().eventos_produto.create({
    data: {
      nome_evento: evento.nome,
      usuario_id: evento.usuarioId ?? null,
      concurso_id: evento.concursoId ?? null,
      ponto_bloqueio: evento.pontoBloqueio ?? null,
      metadata_json: (evento.metadados ?? {}) as object,
    },
  });
}
