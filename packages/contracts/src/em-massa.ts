import { z } from 'zod';

/** O máximo de itens de uma ação em massa: a página visível da lista (ARVORE-53, Q6). */
const MAXIMO_EM_MASSA = 50;

/** Os ids marcados de um concurso: 1 a 50 uuids sem repetir (ARVORE-53). */
export const AcaoEmMassaReq = z.object({
  concursoId: z.uuid(),
  ids: z
    .array(z.uuid())
    .min(1)
    .max(MAXIMO_EM_MASSA)
    .refine((ids) => new Set(ids).size === ids.length, { message: 'ids repetidos' }),
});

export type AcaoEmMassaReq = z.infer<typeof AcaoEmMassaReq>;

/** Por que um item marcado ficou de fora; o texto de cada motivo fica no catálogo da interface. */
const MOTIVOS_RECUSA = ['nao_encontrado', 'tem_filhos', 'tem_questoes_ou_apostilas', 'tem_dados', 'ja_lida', 'colide_no_destino'] as const;

export type MotivoRecusa = (typeof MOTIVOS_RECUSA)[number];

/** Um item recusado: o código é nulo quando o item não existe no concurso (ARVORE-54). */
export const Recusado = z.object({ id: z.uuid(), codigo: z.string().nullable(), motivo: z.enum(MOTIVOS_RECUSA) });

export type Recusado = z.infer<typeof Recusado>;

/** O resumo da exclusão de nós do Raio X (ARVORE-36). */
export const ExclusaoRaioXRes = z.object({ excluidos: z.number().int(), recusados: z.array(Recusado) });

export type ExclusaoRaioXRes = z.infer<typeof ExclusaoRaioXRes>;

/** O resumo da exclusão de questões: as sem uso apagadas, as em uso desativadas (ARVORE-44). */
export const ExclusaoQuestoesRes = z.object({ apagadas: z.number().int(), desativadas: z.number().int(), recusados: z.array(Recusado) });

export type ExclusaoQuestoesRes = z.infer<typeof ExclusaoQuestoesRes>;

/** O resumo da exclusão de apostilas: as lidas por alunos ficam e são recusadas (ARVORE-50). */
export const ExclusaoApostilasRes = z.object({ excluidas: z.number().int(), recusados: z.array(Recusado) });

export type ExclusaoApostilasRes = z.infer<typeof ExclusaoApostilasRes>;

/** Os itens marcados e o subtópico (nível 3) do mesmo concurso para onde eles vão (ARVORE-46, ARVORE-47). */
export const MoverReq = AcaoEmMassaReq.extend({ subtopicoId: z.uuid() });

export type MoverReq = z.infer<typeof MoverReq>;

/** O resumo de um movimento em massa (ARVORE-46, ARVORE-51). */
export const MovimentoRes = z.object({ movidas: z.number().int(), recusados: z.array(Recusado) });

export type MovimentoRes = z.infer<typeof MovimentoRes>;
