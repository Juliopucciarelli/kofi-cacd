import { z } from 'zod';

/** Corpo de toda resposta de erro das rotas /api/v1. `campos` só vem em entrada_invalida. */
export const RespostaErro = z.object({
  erro: z.object({
    codigo: z.string(),
    mensagem: z.string(),
    campos: z.array(z.object({ campo: z.string(), problema: z.string() })).optional(),
    // Só no sem_acesso: por que foi recusado e o recurso recusado (ACESSO-38).
    motivo: z.enum(['plano', 'cota_free_esgotada', 'cacd_oficial']).optional(),
    ponto: z.string().optional(),
  }),
});

export type RespostaErro = z.infer<typeof RespostaErro>;
