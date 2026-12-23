import { TESTES_NIVEL_FREE_POR_FRENTE } from '../constantes.js';

/** Recursos abertos a todo aluno, Free incluído (RN-002). */
export const RECURSOS_ABERTOS = ['raio_x', 'bibliografias', 'incidencia', 'cronograma', 'meu_caderno', 'caderno_erros_treino'] as const;

/** Frentes do Laboratório de Idiomas e Literatura; `AVULSO_IDIOMA_1` guarda uma delas em `escopo_extra`. */
type Frente ='ING' | 'ESP' | 'FR' | 'LIT';

type NivelSimulado = 'iniciante' | 'avancado';

interface Base {
  /** Concurso do item, lido da linha do banco: decide quais licenças e qual cota valem (RN-022). */
  concursoId: string;
}

/** O que um aluno pede para abrir. Os atributos vêm da linha do item, nunca de quem chama. */
export type Recurso = Base &
  (
    | { tipo: (typeof RECURSOS_ABERTOS)[number] }
    | { tipo: 'apostila'; id: string }
    | { tipo: 'questao'; id: string; origem: 'cacd_oficial' | 'mesma_banca' | 'inedita' }
    | { tipo: 'treino_livre' }
    | { tipo: 'baralho'; id: string }
    | { tipo: 'dossie'; id: string; amostraFree: boolean }
    | { tipo: 'idiomas_teste_nivel' | 'idiomas_rodada'; frente: Frente; id: string }
    | { tipo: 'idiomas_relatorio'; frente: Frente }
    | { tipo: 'discursiva_correcao'; id: string }
    | { tipo: 'simulado'; id: string; nivel: NivelSimulado; simuladoFree: boolean }
    | { tipo: 'erros_simulado_caderno'; simuladoId: string; nivel: NivelSimulado }
  );

/** Valor de `consumo_free.recurso`: cada chave tem o seu limite; as de Idiomas contam por frente. */
export type ChaveCota =
  | 'apostila'
  | 'questao_mesma_banca'
  | 'questao_inedita'
  | 'baralho'
  | `idiomas_teste_nivel:${Frente}`
  | `idiomas_rodada:${Frente}`
  | 'discursiva';

/** A chave sem a frente: decide de onde vem o limite. */
type BaseDaCota = ChaveCota extends infer C ? (C extends `${infer B}:${string}` ? B : C) : never;

export type MotivoRecusa = 'plano' | 'cota_free_esgotada' | 'cacd_oficial';

/** As licenças ativas do aluno no concurso do recurso, já filtradas por status e vigência. */
export interface LicencasDoAluno {
  produtos: { codigo: string; escopoExtra: string | null }[];
  simuladosComprados: string[];
}

const LIMITE_DA_BASE = {
  apostila: 'free_apostilas',
  questao_mesma_banca: 'free_questoes_mesma_banca',
  questao_inedita: 'free_questoes_inedita',
  baralho: 'free_baralhos',
  idiomas_teste_nivel: TESTES_NIVEL_FREE_POR_FRENTE,
  idiomas_rodada: 'free_rodadas_idiomas_por_frente',
  discursiva: 'free_discursivas',
} as const satisfies Record<BaseDaCota, string | number>;

/** De onde vem o limite da cota: uma chave de `configuracoes`, ou o número quando a PRD o fixa. */
export function limiteDaCota(chave: ChaveCota): (typeof LIMITE_DA_BASE)[BaseDaCota] {
  return LIMITE_DA_BASE[chave.split(':')[0] as BaseDaCota];
}
