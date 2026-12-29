import { z } from 'zod';
import { CONTAGENS_DA_PREVIA, LinhaRecusadaRes, PreviaRecusada } from './importacao.js';

const total = z.number().int();

/**
 * A prévia da importação de questões: o arquivo inteiro recusado com o motivo (IMPQ-15), ou o resumo do
 * que mudaria, sem gravar (IMPQ-02, IMPQ-03). Só contagens, códigos e gabaritos: nenhuma coluna sigilosa
 * da discursiva (IMPQ-30).
 */
export const PreviaImportacaoQuestoesRes = z.discriminatedUnion('tipo', [
  PreviaRecusada,
  z.object({
    tipo: z.literal('previa'),
    ...CONTAGENS_DA_PREVIA,
    ausentes: total,
    gabaritosTrocados: z.array(z.object({ codigo: z.string(), anterior: z.string().nullable(), novo: z.string().nullable() })),
    porTipo: z.object({ certo_errado: total, multipla_escolha: total, discursiva: total }),
    porOrigem: z.object({ cacd_oficial: total, mesma_banca: total, inedita: total }),
    recusadas: z.array(LinhaRecusadaRes),
  }),
]);

export type PreviaImportacaoQuestoesRes = z.infer<typeof PreviaImportacaoQuestoesRes>;

export const TipoQuestao = z.enum(['certo_errado', 'multipla_escolha', 'discursiva']);

export const SituacaoQuestao = z.enum(['ativa', 'inativa']);

/** A lista de questões do Admin: o concurso, a página e os filtros (ARVORE-40). */
export const ListaQuestoesReq = z.object({
  concursoId: z.uuid(),
  pagina: z.coerce.number().int().min(1).optional(),
  /** A frente (nível 1) do subtópico principal; outra é ignorada. */
  frente: z.uuid().optional(),
  tipo: TipoQuestao.optional(),
  situacao: SituacaoQuestao.optional(),
  /** Trecho do código ou do enunciado. */
  q: z.string().trim().min(2).max(100).optional(),
});

export type ListaQuestoesReq = z.infer<typeof ListaQuestoesReq>;

/**
 * Uma página da lista, em ordem de código, com o total que os filtros acham (ARVORE-40). Só código, tipo,
 * subtópico principal, ano e situação: nem enunciado, nem gabarito, nem comentário, nem coluna da discursiva.
 */
export const ListaQuestoesRes = z.object({
  linhas: z.array(
    z.object({
      id: z.uuid(),
      codigo: z.string(),
      tipo: TipoQuestao,
      subtopico: z.string().nullable(),
      ano: z.number().int().nullable(),
      ativa: z.boolean(),
    }),
  ),
  pagina: z.number().int(),
  totalPaginas: z.number().int(),
  total: z.number().int(),
});

export type ListaQuestoesRes = z.infer<typeof ListaQuestoesRes>;
