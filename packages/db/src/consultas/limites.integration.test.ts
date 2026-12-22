import { describe, expect, it } from 'vitest';
import { obterPrisma } from '../cliente.ts';
import { consumirLimite } from './limites.ts';

describe('consumirLimite', () => {
  it('BASE-39 permite até o máximo na janela e recusa a seguinte com a espera em segundos', async () => {
    const decisoes = [];
    for (let vez = 0; vez < 4; vez += 1) decisoes.push(await consumirLimite('teste:sequencia', 60, 3));
    expect(decisoes.slice(0, 3)).toEqual([0, 1, 2].map(() => ({ permitido: true, retryAfterSeg: null })));
    expect(decisoes[3]?.permitido).toBe(false);
    expect(decisoes[3]?.retryAfterSeg).toBeGreaterThan(55);
    expect(decisoes[3]?.retryAfterSeg).toBeLessThanOrEqual(60);
  });

  it('BASE-39 conta certo com requisições simultâneas, sem deixar passar além do máximo', async () => {
    const decisoes = await Promise.all(Array.from({ length: 25 }, () => consumirLimite('teste:simultaneas', 60, 10)));
    expect(decisoes.filter((decisao) => decisao.permitido)).toHaveLength(10);
  });

  it('BASE-39 recomeça a contagem quando a janela vence', async () => {
    await consumirLimite('teste:janela', 60, 1);
    expect((await consumirLimite('teste:janela', 60, 1)).permitido).toBe(false);
    await obterPrisma().$executeRaw`UPDATE limites_requisicao SET janela_fim = now() - interval '1 second' WHERE chave = 'teste:janela'`;
    expect(await consumirLimite('teste:janela', 60, 1)).toEqual({ permitido: true, retryAfterSeg: null });
  });

  it('BASE-30 chaves diferentes contam separado', async () => {
    expect((await consumirLimite('auth:ip-a', 60, 1)).permitido).toBe(true);
    expect((await consumirLimite('auth:ip-b', 60, 1)).permitido).toBe(true);
  });
});
