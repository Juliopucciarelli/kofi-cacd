import { z } from 'zod';

/** Prévia e confirmação de uma importação recebem o mesmo corpo: o concurso e o CSV como texto (ARVORE-02, ARVORE-04, IMPQ-02, IMPQ-04). */
export const ImportacaoReq = z.object({
  concursoId: z.uuid(),
  arquivoNome: z.string().trim().min(1).max(260),
  conteudo: z.string(),
});

export type ImportacaoReq = z.infer<typeof ImportacaoReq>;

/** Uma linha recusada: número da linha, coluna e motivo, nunca o valor da célula (ARVORE-02, IMPQ-02, N6). */
export const LinhaRecusadaRes = z.object({ linha: z.number().int(), coluna: z.string(), motivo: z.string() });

/** Um arquivo .md recusado: o nome e o motivo, nunca o texto (CONTEUDO-01, CONTEUDO-02). */
export const ArquivoRecusadoRes = z.object({ arquivo: z.string(), motivo: z.string() });

/** O arquivo ou o envio inteiro recusado na prévia, com o motivo (IMPQ-15, CONTEUDO-07). */
export const PreviaRecusada = z.object({ tipo: z.literal('recusado'), motivo: z.string() });

/** As contagens comuns às prévias de questões e de apostilas: novas, alteradas e iguais (IMPQ-02, CONTEUDO-01). */
export const CONTAGENS_DA_PREVIA = { novas: z.number().int(), alteradas: z.number().int(), iguais: z.number().int() };

export const UltimaImportacaoReq =z.object({ concursoId: z.uuid() });

/**
 * A última importação do concurso, do Raio X ou de questões, ou nenhuma: status, data em Brasília, Admin
 * que confirmou, avanço dos pacotes e, quando concluída, as contagens e as recusadas (ARVORE-25,
 * ARVORE-26, IMPQ-18, IMPQ-19). Nunca o conteúdo do arquivo (IMPQ-30).
 */
export const UltimaImportacaoRes = z.object({
  importacao: z
    .object({
      id: z.uuid(),
      status: z.enum(['em_andamento', 'concluida', 'falhou']),
      criadaEm: z.string(),
      adminNome: z.string().nullable(),
      pacotesProcessados: z.number().int(),
      pacotesTotal: z.number().int(),
      contagens: z.object({ criados: z.number().int(), alterados: z.number().int(), mantidos: z.number().int(), recusados: z.number().int() }),
      recusadas: z.array(z.union([LinhaRecusadaRes, ArquivoRecusadoRes])),
    })
    .nullable(),
});

export type UltimaImportacaoRes = z.infer<typeof UltimaImportacaoRes>;

/** A confirmação: o arquivo inteiro recusado com o motivo (ARVORE-15, IMPQ-15), ou a importação criada "Em andamento" (ARVORE-04, IMPQ-04). */
export const ConfirmacaoImportacaoRes = z.discriminatedUnion('tipo', [
  z.object({ tipo: z.literal('recusado'), motivo: z.string() }),
  z.object({ tipo: z.literal('iniciada'), id: z.uuid() }),
]);

export type ConfirmacaoImportacaoRes = z.infer<typeof ConfirmacaoImportacaoRes>;
