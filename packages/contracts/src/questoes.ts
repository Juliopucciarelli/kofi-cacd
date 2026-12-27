import { z } from 'zod';
import { CONTAGENS_DA_PREVIA, LinhaRecusadaRes, PreviaRecusada } from './importacao.js';

const total = z.number().int();

/**
 * A prévia da importação de questões: o arquivo inteiro recusado com o motivo (IMPQ-15), ou o resumo do
 * que mudaria, sem gravar (IMPQ-02, IMPQ-03). Só contagens, códigos e gabaritos: nenhuma coluna sigilosa
 * da discursiva (IMPQ-30).
 */
export const PreviaImportacaoQuestoesRes = z.discriminatedUnion('tipo', [
  PreviaRecusada,
  z.object({
    tipo: z.literal('previa'),
    ...CONTAGENS_DA_PREVIA,
    ausentes: total,
    gabaritosTrocados: z.array(z.object({ codigo: z.string(), anterior: z.string().nullable(), novo: z.string().nullable() })),
    porTipo: z.object({ certo_errado: total, multipla_escolha: total, discursiva: total }),
    porOrigem: z.object({ cacd_oficial: total, mesma_banca: total, inedita: total }),
    recusadas: z.array(LinhaRecusadaRes),
  }),
]);

export type PreviaImportacaoQuestoesRes = z.infer<typeof PreviaImportacaoQuestoesRes>;
