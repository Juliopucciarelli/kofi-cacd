/** Recursos abertos a todo aluno, Free incluído (RN-002). */
export const RECURSOS_ABERTOS = ['raio_x', 'bibliografias', 'incidencia', 'cronograma', 'meu_caderno', 'caderno_erros_treino'] as const;

interface Base {
  /** Concurso do item, lido da linha do banco: decide quais licenças e qual cota valem (RN-022). */
  concursoId: string;
}

/** O que um aluno pede para abrir. Os atributos vêm da linha do item, nunca de quem chama. */
export type Recurso = (Base & { tipo: (typeof RECURSOS_ABERTOS)[number] }) | (Base & { tipo: 'apostila'; id: string });

/** Valor de `consumo_free.recurso`: cada chave tem o seu limite. */
export type ChaveCota = 'apostila';

export type MotivoRecusa = 'plano' | 'cota_free_esgotada' | 'cacd_oficial';

/** As licenças ativas do aluno no concurso do recurso, já filtradas por status e vigência. */
export interface LicencasDoAluno {
  produtos: { codigo: string; escopoExtra: string | null }[];
  simuladosComprados: string[];
}

/** De qual chave de `configuracoes` vem o limite de cada cota. */
export const CONFIG_DO_LIMITE = {
  apostila: 'free_apostilas',
} as const satisfies Record<ChaveCota, string>;
