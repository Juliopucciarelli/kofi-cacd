import { obterPrisma } from '../cliente.js';

export interface DecisaoLimite {
  permitido: boolean;
  /** Segundos até a janela liberar; null quando permitido. */
  retryAfterSeg: number | null;
}

/**
 * Conta uma requisição para `chave` numa janela fixa de `janelaSeg` segundos, num único
 * INSERT ... ON CONFLICT DO UPDATE: a janela vencida recomeça em 1 e a vigente soma 1. Vale
 * para todas as instâncias, porque o contador fica no Postgres (AD-004, BASE-30, BASE-39).
 */
export async function consumirLimite(chave: string, janelaSeg: number, max: number): Promise<DecisaoLimite> {
  const [linha] = await obterPrisma().$queryRaw<{ contagem: number; restante: number }[]>`
    INSERT INTO limites_requisicao AS l (chave, contagem, janela_inicio, janela_fim)
    VALUES (${chave}, 1, now(), now() + make_interval(secs => ${janelaSeg}))
    ON CONFLICT (chave) DO UPDATE SET
      contagem = CASE WHEN l.janela_fim <= now() THEN 1 ELSE l.contagem + 1 END,
      janela_inicio = CASE WHEN l.janela_fim <= now() THEN now() ELSE l.janela_inicio END,
      janela_fim = CASE WHEN l.janela_fim <= now() THEN now() + make_interval(secs => ${janelaSeg}) ELSE l.janela_fim END
    RETURNING contagem, ceil(extract(epoch FROM janela_fim - now()))::int AS restante`;
  if (!linha) throw new Error('consumirLimite não devolveu a contagem');
  const permitido = linha.contagem <= max;
  return { permitido, retryAfterSeg: permitido ? null : Math.max(1, linha.restante) };
}

/** Apaga os contadores com janela vencida em `agora`; os vigentes ficam (BASE-47). */
export async function limparLimitesVencidos(agora: Date): Promise<number> {
  const { count } = await obterPrisma().limites_requisicao.deleteMany({ where: { janela_fim: { lte: agora } } });
  return count;
}
