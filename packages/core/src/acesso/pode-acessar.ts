import { type ChaveCota, type LicencasDoAluno, type MotivoRecusa, RECURSOS_ABERTOS, type Recurso } from './recursos.js';

const PASSAPORTES = ['PASSAPORTE_INICIANTE', 'PASSAPORTE_AVANCADO'];

/** Produtos que liberam cada recurso pago (REQ-029, Parte 1 §2.2 e §2.3). */
const PRODUTOS_DO_RECURSO: Record<Exclude<Recurso['tipo'], (typeof RECURSOS_ABERTOS)[number]>, string[]> = {
  apostila: [...PASSAPORTES, 'AVULSO_APOSTILAS'],
};

export type DecisaoFinal = { permitido: true; contar: boolean } | { permitido: false; motivo: MotivoRecusa };
export type DecisaoAcesso = DecisaoFinal | { precisaConsumo: { chave: ChaveCota; recursoId: string } };

export interface ConsumoDaCota {
  /** O item já está gravado em consumo_free. */
  jaContado: boolean;
  /** Itens já gravados nesta cota, no concurso. */
  contados: number;
  limite: number;
}

export interface EntradaAcesso {
  licencas: LicencasDoAluno;
  recurso: Recurso;
  consumo?: ConsumoDaCota;
}

const LIBERADO: DecisaoFinal = { permitido: true, contar: false };

function ehAberto(recurso: Recurso): boolean {
  return (RECURSOS_ABERTOS as readonly string[]).includes(recurso.tipo);
}

function licencaCobre(licencas: LicencasDoAluno, recurso: Recurso): boolean {
  if (ehAberto(recurso)) return true;
  const produtos = PRODUTOS_DO_RECURSO[recurso.tipo as keyof typeof PRODUTOS_DO_RECURSO];
  return licencas.produtos.some((licenca) => produtos.includes(licenca.codigo));
}

function cotaDo(recurso: Recurso): { chave: ChaveCota; recursoId: string } | null {
  return recurso.tipo === 'apostila' ? { chave: 'apostila', recursoId: recurso.id } : null;
}

/**
 * A matriz de acesso da REQ-029: o único lugar que sabe o que cada plano libera. Sem `consumo`, um
 * recurso que depende da cota Free volta como `precisaConsumo`; quem chama lê o consumo sob lock e
 * chama de novo. Ordem: aberto → licença → item já contado → limite.
 */
export function podeAcessar(entrada: EntradaAcesso & { consumo: ConsumoDaCota }): DecisaoFinal;
export function podeAcessar(entrada: EntradaAcesso): DecisaoAcesso;
export function podeAcessar({ licencas, recurso, consumo }: EntradaAcesso): DecisaoAcesso {
  if (licencaCobre(licencas, recurso)) return LIBERADO;
  const cota = cotaDo(recurso);
  if (!cota) return { permitido: false, motivo: 'plano' };
  if (!consumo) return { precisaConsumo: cota };
  if (consumo.jaContado) return LIBERADO;
  if (consumo.contados < consumo.limite) return { permitido: true, contar: true };
  return { permitido: false, motivo: 'cota_free_esgotada' };
}
