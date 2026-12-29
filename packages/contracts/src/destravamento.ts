import { z } from 'zod';
import { CODIGOS_PASSAPORTE } from './planos.js';

/** De onde o modal de destravamento foi aberto; as telas de item trancado acrescentam os seus (CHECKOUT-18). */
export const PONTOS_BLOQUEIO_MODAL = ['cabecalho_upgrade'] as const;
export type PontoBloqueioModal = (typeof PONTOS_BLOQUEIO_MODAL)[number];

/** `POST /api/v1/destravamento/aberturas`: só o ponto; o concurso é sempre o escolhido do aluno (CHECKOUT-17). */
export const AbrirModalReq = z.object({ pontoBloqueio: z.enum(PONTOS_BLOQUEIO_MODAL) });
export type AbrirModalReq = z.infer<typeof AbrirModalReq>;

/** Os Passaportes que o aluno ainda não tem, com o preço cheio e o do Pix já calculados no servidor (CHECKOUT-09 a CHECKOUT-16). */
export const OfertaRes = z.object({
  passaportes: z.array(z.object({ codigo: z.enum(CODIGOS_PASSAPORTE), precoCentavos: z.number().int(), precoPixCentavos: z.number().int() })),
  avisoUpgradeProporcional: z.boolean(),
});
export type OfertaRes = z.infer<typeof OfertaRes>;

/** `POST /api/v1/concurso`: o concurso que o aluno escolhe em `/concurso` (CHECKOUT-03). */
export const EscolherConcursoReq = z.object({ concursoId: z.uuid() });
export type EscolherConcursoReq = z.infer<typeof EscolherConcursoReq>;

/** O concurso gravado como escolhido do aluno (CHECKOUT-03). */
export const ConcursoEscolhidoRes = z.object({ concursoId: z.uuid() });
export type ConcursoEscolhidoRes = z.infer<typeof ConcursoEscolhidoRes>;
