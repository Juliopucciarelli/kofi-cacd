import { z } from 'zod';

/** A prévia da importação de questões: o arquivo inteiro recusado com o motivo (IMPQ-15), ou o resumo do que mudaria, sem gravar (IMPQ-03). */
export const PreviaImportacaoQuestoesRes = z.discriminatedUnion('tipo', [
  z.object({ tipo: z.literal('recusado'), motivo: z.string() }),
  z.object({ tipo: z.literal('previa'), novas: z.number().int() }),
]);

export type PreviaImportacaoQuestoesRes = z.infer<typeof PreviaImportacaoQuestoesRes>;
