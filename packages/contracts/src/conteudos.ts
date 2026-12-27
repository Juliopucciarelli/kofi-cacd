import { z } from 'zod';
import { CONTAGENS_DA_PREVIA, PreviaRecusada } from './importacao.js';

/** Um arquivo .md do envio: o nome e o texto, já decodificado como UTF-8 pelo navegador (CONTEUDO-01). */
const ArquivoMd = z.object({ nome: z.string().min(1).max(260), conteudo: z.string() });

/**
 * Prévia e confirmação da importação de apostilas recebem o mesmo corpo: o concurso e os arquivos. A
 * lista vazia passa aqui e é recusada pela regra do envio (CONTEUDO-07).
 */
export const ImportacaoApostilasReq = z.object({ concursoId: z.uuid(), arquivos: z.array(ArquivoMd) });

export type ImportacaoApostilasReq = z.infer<typeof ImportacaoApostilasReq>;

/** Um arquivo recusado: o nome e o motivo (CONTEUDO-01, CONTEUDO-02). */
const ArquivoRecusadoRes = z.object({ arquivo: z.string(), motivo: z.string() });

/** A prévia: o envio inteiro recusado com o motivo (CONTEUDO-07), ou o resumo do que mudaria, sem gravar (CONTEUDO-01). */
export const PreviaImportacaoApostilasRes = z.discriminatedUnion('tipo', [
  PreviaRecusada,
  z.object({
    tipo: z.literal('previa'),
    ...CONTAGENS_DA_PREVIA,
    porTrilha: z.object({ iniciante: z.number().int(), avancado: z.number().int() }),
    recusadas: z.array(ArquivoRecusadoRes),
  }),
]);

export type PreviaImportacaoApostilasRes = z.infer<typeof PreviaImportacaoApostilasRes>;
