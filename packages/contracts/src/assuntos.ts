import { z } from 'zod';

/** Prévia e confirmação da importação da árvore recebem o mesmo corpo: o concurso e o CSV como texto (ARVORE-02, ARVORE-04). */
export const ImportacaoArvoreReq = z.object({
  concursoId: z.uuid(),
  arquivoNome: z.string().trim().min(1).max(260),
  conteudo: z.string(),
});

export type ImportacaoArvoreReq = z.infer<typeof ImportacaoArvoreReq>;

const LinhaRecusada = z.object({ linha: z.number().int(), coluna: z.string(), motivo: z.string() });

export const UltimaImportacaoArvoreReq = z.object({ concursoId: z.uuid() });

/**
 * A última importação da árvore do concurso, ou nenhuma: status, data em Brasília, Admin que confirmou,
 * avanço dos pacotes e, quando concluída, as contagens e as recusadas (ARVORE-04, ARVORE-25, ARVORE-26).
 */
export const UltimaImportacaoArvoreRes = z.object({
  importacao: z
    .object({
      id: z.uuid(),
      status: z.enum(['em_andamento', 'concluida', 'falhou']),
      criadaEm: z.string(),
      adminNome: z.string().nullable(),
      pacotesProcessados: z.number().int(),
      pacotesTotal: z.number().int(),
      contagens: z.object({ criados: z.number().int(), alterados: z.number().int(), mantidos: z.number().int(), recusados: z.number().int() }),
      recusadas: z.array(LinhaRecusada),
    })
    .nullable(),
});

export type UltimaImportacaoArvoreRes = z.infer<typeof UltimaImportacaoArvoreRes>;

/** A prévia: o arquivo inteiro recusado com o motivo (ARVORE-15), ou o resumo do que mudaria, sem gravar (ARVORE-02, ARVORE-03). */
export const PreviaImportacaoArvoreRes = z.discriminatedUnion('tipo', [
  z.object({ tipo: z.literal('recusado'), motivo: z.string() }),
  z.object({
    tipo: z.literal('previa'),
    novos: z.number().int(),
    alterados: z.number().int(),
    iguais: z.number().int(),
    paisDeduzidos: z.number().int(),
    ausentes: z.array(z.string()),
    porFaixa: z.array(z.object({ faixa: z.enum(['A', 'B', 'C', 'D']), rotulo: z.string(), total: z.number().int() })),
    recusadas: z.array(LinhaRecusada),
  }),
]);

export type PreviaImportacaoArvoreRes = z.infer<typeof PreviaImportacaoArvoreRes>;

/** A confirmação: o arquivo inteiro recusado com o motivo (ARVORE-15), ou a importação criada "Em andamento" (ARVORE-04). */
export const ConfirmacaoImportacaoArvoreRes = z.discriminatedUnion('tipo', [
  z.object({ tipo: z.literal('recusado'), motivo: z.string() }),
  z.object({ tipo: z.literal('iniciada'), id: z.uuid() }),
]);

export type ConfirmacaoImportacaoArvoreRes = z.infer<typeof ConfirmacaoImportacaoArvoreRes>;
