import { z } from 'zod';

/** Os 2 planos que cada concurso vende na Onda 1 (AD-019). */
export const CODIGOS_PASSAPORTE = ['PASSAPORTE_INICIANTE', 'PASSAPORTE_AVANCADO'] as const;

export type CodigoPassaporte = (typeof CODIGOS_PASSAPORTE)[number];

/** O campo de `SalvarPrecosReq` (e do formulário) com o preço cheio de cada Passaporte. */
export const CAMPO_DO_PASSAPORTE = { PASSAPORTE_INICIANTE: 'precoIniciante', PASSAPORTE_AVANCADO: 'precoAvancado' } as const;

const PRECO_INVALIDO = { message: 'Informe um preço entre R$ 0,01 e R$ 100.000,00.' };

/** O preço cheio em centavos, de R$ 0,01 a R$ 100.000,00 (PLANOS-06). */
const PrecoCentavos = z.number(PRECO_INVALIDO).int(PRECO_INVALIDO).min(1, PRECO_INVALIDO).max(10_000_000, PRECO_INVALIDO);

const DESCONTO_INVALIDO = { message: 'Informe um desconto entre 0% e 50%, com até 2 casas decimais.' };

/** O desconto do Pix em pontos-base (7,25% = 725), de 0 a 5.000; mais de 2 casas chega como não inteiro (PLANOS-07). */
const DescontoPixPontosBase = z.number(DESCONTO_INVALIDO).int(DESCONTO_INVALIDO).min(0, DESCONTO_INVALIDO).max(5000, DESCONTO_INVALIDO);

/**
 * `PUT /api/v1/admin/planos`: só os campos que o Admin alterou na tela. Chave ausente = não alterado, o servidor
 * não lê nem grava esse valor (PLANOS-19); `null` = preço esvaziado (PLANOS-06, PLANOS-11).
 */
export const SalvarPrecosReq = z.object({
  concursoId: z.uuid(),
  precoIniciante: PrecoCentavos.nullable().optional(),
  precoAvancado: PrecoCentavos.nullable().optional(),
  descontoPixPontosBase: DescontoPixPontosBase.optional(),
});
export type SalvarPrecosReq = z.infer<typeof SalvarPrecosReq>;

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
