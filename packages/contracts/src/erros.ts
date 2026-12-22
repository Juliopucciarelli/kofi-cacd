import { z } from 'zod';

/** Corpo de toda resposta de erro das rotas /api/v1. `campos` só vem em entrada_invalida. */
export const RespostaErro = z.object({
  erro: z.object({
    codigo: z.string(),
    mensagem: z.string(),
    campos: z.array(z.object({ campo: z.string(), problema: z.string() })).optional(),
  }),
});

export type RespostaErro = z.infer<typeof RespostaErro>;
