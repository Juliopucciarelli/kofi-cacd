import { z } from 'zod';

/** Os 2 planos que cada concurso vende na Onda 1 (AD-019). */
export const CODIGOS_PASSAPORTE = ['PASSAPORTE_INICIANTE', 'PASSAPORTE_AVANCADO'] as const;

export type CodigoPassaporte = (typeof CODIGOS_PASSAPORTE)[number];

/** `GET /api/v1/admin/planos?concursoId=`: os preços de um concurso (PLANOS-01, PLANOS-13). */
export const LerPrecosReq = z.object({ concursoId: z.uuid() });

/**
 * Os 2 Passaportes do concurso, cada um com o preço cheio em centavos ou `null` quando o concurso ainda não o
 * tem, e o desconto do Pix do concurso em pontos-base (PLANOS-01, PLANOS-11).
 */
export const PrecosRes = z.object({
  concurso: z.object({ id: z.uuid(), nome: z.string() }),
  planos: z.array(z.object({ codigo: z.enum(CODIGOS_PASSAPORTE), nome: z.string(), precoCentavos: z.number().int().nullable() })),
  descontoPixPontosBase: z.number().int(),
});
export type PrecosRes = z.infer<typeof PrecosRes>;
