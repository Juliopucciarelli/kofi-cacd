import { z } from 'zod';

/** Prévia e confirmação de uma importação recebem o mesmo corpo: o concurso e o CSV como texto (ARVORE-02, ARVORE-04, IMPQ-02, IMPQ-04). */
export const ImportacaoReq = z.object({
  concursoId: z.uuid(),
  arquivoNome: z.string().trim().min(1).max(260),
  conteudo: z.string(),
});

export type ImportacaoReq = z.infer<typeof ImportacaoReq>;

/** Uma linha recusada: número da linha, coluna e motivo, nunca o valor da célula (ARVORE-02, IMPQ-02, N6). */
export const LinhaRecusadaRes = z.object({ linha: z.number().int(), coluna: z.string(), motivo: z.string() });

/** A confirmação: o arquivo inteiro recusado com o motivo (ARVORE-15, IMPQ-15), ou a importação criada "Em andamento" (ARVORE-04, IMPQ-04). */
export const ConfirmacaoImportacaoRes = z.discriminatedUnion('tipo', [
  z.object({ tipo: z.literal('recusado'), motivo: z.string() }),
  z.object({ tipo: z.literal('iniciada'), id: z.uuid() }),
]);

export type ConfirmacaoImportacaoRes = z.infer<typeof ConfirmacaoImportacaoRes>;
