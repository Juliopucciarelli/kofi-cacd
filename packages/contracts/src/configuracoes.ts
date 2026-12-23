import { z } from 'zod';

const inteiroPositivo = z.number().int().positive();
const inteiroNaoNegativo = z.number().int().nonnegative();
const percentual = z.number().int().min(1).max(99);

/**
 * Schema do `valor_json` de cada chave de `configuracoes` (design.md, "Parâmetros de configuracoes").
 * O valor guardado é puro: número, objeto ou lista.
 */
export const ESQUEMAS_CONFIGURACAO = {
  ia_teto_mensal_idiomas_pago: inteiroPositivo,
  ia_teto_mensal_discursivas_pago: inteiroPositivo,
  ia_hardcap_diario_usd_free: z.number().positive(),
  ia_alerta_diario_usd: z.number().positive(),
  simulado_min_participantes: inteiroPositivo,
  free_apostilas: inteiroNaoNegativo,
  free_questoes_mesma_banca: inteiroNaoNegativo,
  free_questoes_inedita: inteiroNaoNegativo,
  free_baralhos: inteiroNaoNegativo,
  free_dossies_atualidades: inteiroNaoNegativo,
  free_rodadas_idiomas_por_frente: inteiroNaoNegativo,
  free_discursivas: inteiroNaoNegativo,
  // A faixa D não tem corte: é o restante (REQ-017).
  faixas_cortes_pct: z
    .object({ A: percentual, B: percentual, C: percentual })
    .refine((faixas) => faixas.A < faixas.B && faixas.B < faixas.C, { message: 'os cortes precisam crescer de A para C' }),
  cronograma_horas_semana: z
    .object({ minimo: inteiroPositivo, maximo: inteiroPositivo, sugestao: inteiroPositivo })
    .refine((horas) => horas.minimo <= horas.sugestao && horas.sugestao <= horas.maximo, {
      message: 'precisa valer minimo <= sugestao <= maximo',
    }),
  cronograma_recalculos_por_hora: inteiroPositivo,
  avisos_vigencia_dias: z.array(inteiroPositivo),
  limite_login_por_minuto: inteiroPositivo,
  limite_requisicoes_por_minuto: inteiroPositivo,
} as const;

export type ChaveConfiguracao = keyof typeof ESQUEMAS_CONFIGURACAO;
export type ValorConfiguracao<C extends ChaveConfiguracao> = z.infer<(typeof ESQUEMAS_CONFIGURACAO)[C]>;
