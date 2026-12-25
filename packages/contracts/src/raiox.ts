import { z } from 'zod';
import { LinhaRecusadaRes as LinhaRecusada } from './importacao.js';

/** A prévia: o arquivo inteiro recusado com o motivo (ARVORE-15), ou o resumo do que mudaria, sem gravar (ARVORE-02, ARVORE-03). */
export const PreviaImportacaoRaioXRes = z.discriminatedUnion('tipo', [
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

export type PreviaImportacaoRaioXRes = z.infer<typeof PreviaImportacaoRaioXRes>;
