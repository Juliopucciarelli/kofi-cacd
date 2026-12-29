import { z } from 'zod';

/** `POST /api/v1/concurso`: o concurso que o aluno escolhe em `/concurso` (CHECKOUT-03). */
export const EscolherConcursoReq = z.object({ concursoId: z.uuid() });
export type EscolherConcursoReq = z.infer<typeof EscolherConcursoReq>;

/** O concurso gravado como escolhido do aluno (CHECKOUT-03). */
export const ConcursoEscolhidoRes = z.object({ concursoId: z.uuid() });
export type ConcursoEscolhidoRes = z.infer<typeof ConcursoEscolhidoRes>;
