import { z } from 'zod';
import { ArquivoRecusadoRes, CONTAGENS_DA_PREVIA, PreviaRecusada } from './importacao.js';

/** Um arquivo .md do envio: o nome e o texto, já decodificado como UTF-8 pelo navegador (CONTEUDO-01). */
const ArquivoMd = z.object({ nome: z.string().min(1).max(260), conteudo: z.string() });

/**
 * Prévia e confirmação da importação de apostilas recebem o mesmo corpo: o concurso e os arquivos. A
 * lista vazia passa aqui e é recusada pela regra do envio (CONTEUDO-07).
 */
export const ImportacaoApostilasReq = z.object({ concursoId: z.uuid(), arquivos: z.array(ArquivoMd) });

export type ImportacaoApostilasReq = z.infer<typeof ImportacaoApostilasReq>;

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

export const TrilhaApostila = z.enum(['iniciante', 'avancado']);

export const StatusApostila = z.enum(['rascunho', 'publicado', 'arquivado']);

/** A lista do Admin: o concurso, a página e os filtros, todos juntos (CONTEUDO-16, CONTEUDO-17). */
export const ListaApostilasReq = z.object({
  concursoId: z.uuid(),
  pagina: z.coerce.number().int().min(1).optional(),
  trilha: TrilhaApostila.optional(),
  status: StatusApostila.optional(),
  q: z.string().trim().min(2).max(100).optional(),
});

export type ListaApostilasReq = z.infer<typeof ListaApostilasReq>;

const ApostilaResumoRes = z.object({
  id: z.uuid(),
  codigo: z.string(),
  titulo: z.string(),
  trilha: TrilhaApostila,
  status: StatusApostila,
  duracaoMin: z.number().int(),
  versao: z.number().int(),
});

/** Uma página da lista, em ordem de código, com o total que os filtros acham (CONTEUDO-16, CONTEUDO-17). */
export const ListaApostilasRes = z.object({
  linhas: z.array(ApostilaResumoRes),
  pagina: z.number().int(),
  totalPaginas: z.number().int(),
  total: z.number().int(),
});

export type ListaApostilasRes = z.infer<typeof ListaApostilasRes>;
