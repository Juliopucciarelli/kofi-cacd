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

/** Valor de `consumo_free.recurso`: cada chave tem o seu limite. */
export type ChaveCota = 'apostila' | 'questao_mesma_banca' | 'questao_inedita' | 'baralho';

export type MotivoRecusa = 'plano' | 'cota_free_esgotada' | 'cacd_oficial';

/** As licenças ativas do aluno no concurso do recurso, já filtradas por status e vigência. */
export interface LicencasDoAluno {
  produtos: { codigo: string; escopoExtra: string | null }[];
  simuladosComprados: string[];
}

/** De qual chave de `configuracoes` vem o limite de cada cota. */
export const CONFIG_DO_LIMITE = {
  apostila: 'free_apostilas',
  questao_mesma_banca: 'free_questoes_mesma_banca',
  questao_inedita: 'free_questoes_inedita',
  baralho: 'free_baralhos',
} as const satisfies Record<ChaveCota, string>;
