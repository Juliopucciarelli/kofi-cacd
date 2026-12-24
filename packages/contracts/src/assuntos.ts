import { z } from 'zod';

/** Prévia e confirmação da importação da árvore recebem o mesmo corpo: o concurso e o CSV como texto (ARVORE-02, ARVORE-04). */
export const ImportacaoArvoreReq = z.object({
  concursoId: z.uuid(),
  arquivoNome: z.string().trim().min(1).max(260),
  conteudo: z.string(),
});

export type ImportacaoArvoreReq = z.infer<typeof ImportacaoArvoreReq>;

const LinhaRecusada = z.object({ linha: z.number().int(), coluna: z.string(), motivo: z.string() });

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
