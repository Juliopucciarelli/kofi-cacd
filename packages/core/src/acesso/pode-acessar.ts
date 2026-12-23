import type { ChaveCota, LicencasDoAluno, MotivoRecusa, Recurso } from './recursos.js';

const PASSAPORTES = ['PASSAPORTE_INICIANTE', 'PASSAPORTE_AVANCADO'];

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

/**
 * Se uma licença do aluno libera o recurso (REQ-029; Parte 1 §2.2 e §2.3 da PRD). As licenças se
 * somam: basta uma (ACESSO-16). A cortesia é uma licença como as outras (ACESSO-18).
 */
function licencaCobre({ produtos, simuladosComprados }: LicencasDoAluno, recurso: Recurso): boolean {
  const tem = (...codigos: string[]) => produtos.some((licenca) => codigos.includes(licenca.codigo));
  switch (recurso.tipo) {
    case 'raio_x':
    case 'bibliografias':
    case 'incidencia':
    case 'cronograma':
    case 'meu_caderno':
    case 'caderno_erros_treino':
      return true;
    case 'apostila':
      return tem(...PASSAPORTES, 'AVULSO_APOSTILAS');
    case 'questao':
    case 'treino_livre':
      return tem(...PASSAPORTES, 'AVULSO_QUESTOES');
    case 'baralho':
      return tem(...PASSAPORTES, 'AVULSO_FLASHCARDS');
    case 'dossie':
      // O dossiê marcado `amostra_free` é aberto a todos, sem cota (ACESSO-28).
      return recurso.amostraFree || tem(...PASSAPORTES, 'AVULSO_ATUALIDADES');
    case 'idiomas_relatorio':
      // O relatório `.docx` da frente vem com a degustação do Free (ACESSO-29).
      return true;
    case 'idiomas_teste_nivel':
    case 'idiomas_rodada':
      return (
        tem(...PASSAPORTES, 'AVULSO_IDIOMAS_4') ||
        produtos.some((licenca) => licenca.codigo === 'AVULSO_IDIOMA_1' && licenca.escopoExtra === recurso.frente)
      );
    case 'discursiva_correcao':
      return tem('PASSAPORTE_AVANCADO', 'AVULSO_DISCURSIVAS');
    case 'simulado':
      if (recurso.simuladoFree || simuladosComprados.includes(recurso.id)) return true;
      return recurso.nivel === 'iniciante' ? tem(...PASSAPORTES, 'AVULSO_SIM_INI_CICLO') : tem('PASSAPORTE_AVANCADO', 'AVULSO_SIM_ADV_CICLO');
    case 'erros_simulado_caderno':
      if (simuladosComprados.includes(recurso.simuladoId)) return true;
      return tem(...PASSAPORTES, recurso.nivel === 'iniciante' ? 'AVULSO_SIM_INI_CICLO' : 'AVULSO_SIM_ADV_CICLO');
  }
}

/** A cota Free que o recurso gasta, ou `null` quando nada no Free o libera (motivo `plano`). */
function cotaDo(recurso: Recurso): { chave: ChaveCota; recursoId: string } | null {
  switch (recurso.tipo) {
    case 'apostila':
      return { chave: 'apostila', recursoId: recurso.id };
    case 'questao':
      if (recurso.origem === 'cacd_oficial') return null;
      return { chave: recurso.origem === 'mesma_banca' ? 'questao_mesma_banca' : 'questao_inedita', recursoId: recurso.id };
    case 'baralho':
      return { chave: 'baralho', recursoId: recurso.id };
    case 'idiomas_teste_nivel':
    case 'idiomas_rodada':
      return { chave: `${recurso.tipo}:${recurso.frente}`, recursoId: recurso.id };
    case 'discursiva_correcao':
      return { chave: 'discursiva', recursoId: recurso.id };
    default:
      return null;
  }
}

/**
 * A matriz de acesso da REQ-029: o único lugar que sabe o que cada plano libera. Sem `consumo`, um
 * recurso que depende da cota Free volta como `precisaConsumo`; quem chama lê o consumo sob lock e
 * chama de novo. Ordem: aberto ou licença → `cacd_oficial` → item já contado → limite.
 */
export function podeAcessar(entrada: EntradaAcesso & { consumo: ConsumoDaCota }): DecisaoFinal;
export function podeAcessar(entrada: EntradaAcesso): DecisaoAcesso;
export function podeAcessar({ licencas, recurso, consumo }: EntradaAcesso): DecisaoAcesso {
  if (licencaCobre(licencas, recurso)) return LIBERADO;
  // Antes de qualquer cota: a prova oficial nunca abre no Free, nem gasta cota (ACESSO-25).
  if (recurso.tipo === 'questao' && recurso.origem === 'cacd_oficial') return { permitido: false, motivo: 'cacd_oficial' };
  const cota = cotaDo(recurso);
  if (!cota) return { permitido: false, motivo: 'plano' };
  if (!consumo) return { precisaConsumo: cota };
  if (consumo.jaContado) return LIBERADO;
  if (consumo.contados < consumo.limite) return { permitido: true, contar: true };
  return { permitido: false, motivo: 'cota_free_esgotada' };
}
