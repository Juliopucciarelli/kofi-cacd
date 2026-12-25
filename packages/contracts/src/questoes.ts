import { z } from 'zod';
import { LinhaRecusadaRes } from './importacao.js';

const total = z.number().int();

/**
 * A prévia da importação de questões: o arquivo inteiro recusado com o motivo (IMPQ-15), ou o resumo do
 * que mudaria, sem gravar (IMPQ-02, IMPQ-03). Só contagens, códigos e gabaritos: nenhuma coluna sigilosa
 * da discursiva (IMPQ-30).
 */
export const PreviaImportacaoQuestoesRes = z.discriminatedUnion('tipo', [
  z.object({ tipo: z.literal('recusado'), motivo: z.string() }),
  z.object({
    tipo: z.literal('previa'),
    novas: total,
    alteradas: total,
    iguais: total,
    ausentes: total,
    gabaritosTrocados: z.array(z.object({ codigo: z.string(), anterior: z.string().nullable(), novo: z.string().nullable() })),
    porTipo: z.object({ certo_errado: total, multipla_escolha: total, discursiva: total }),
    porOrigem: z.object({ cacd_oficial: total, mesma_banca: total, inedita: total }),
    recusadas: z.array(LinhaRecusadaRes),
  }),
]);

export type PreviaImportacaoQuestoesRes = z.infer<typeof PreviaImportacaoQuestoesRes>;
