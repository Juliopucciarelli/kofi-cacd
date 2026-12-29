import type { Recusado } from '@kofi/contracts';

/** Os ids pedidos que a trava não achou no concurso: recusados como `nao_encontrado`, sem código (ARVORE-54). */
export function naoEncontrados(ids: readonly string[], achados: readonly { id: string }[]): Recusado[] {
  const presentes = new Set(achados.map(({ id }) => id));
  return ids.filter((id) => !presentes.has(id)).map((id) => ({ id, codigo: null, motivo: 'nao_encontrado' }));
}
