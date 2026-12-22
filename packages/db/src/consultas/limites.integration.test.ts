import { describe, expect, it } from 'vitest';
import { obterPrisma } from '../cliente.ts';
import { consumirLimite, limparLimitesVencidos } from './limites.ts';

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

  it('BASE-47 limparLimitesVencidos apaga só os contadores vencidos, e rodar de novo dá o mesmo resultado', async () => {
    await consumirLimite('teste:vencido', 60, 5);
    await consumirLimite('teste:vigente', 60, 5);
    await obterPrisma().$executeRaw`UPDATE limites_requisicao SET janela_fim = now() - interval '1 second' WHERE chave = 'teste:vencido'`;
    const agora = new Date();
    expect(await limparLimitesVencidos(agora)).toBeGreaterThanOrEqual(1);
    const chaves = async () => (await obterPrisma().limites_requisicao.findMany({ select: { chave: true } })).map((l) => l.chave).sort();
    const depois = await chaves();
    expect(depois).toContain('teste:vigente');
    expect(depois).not.toContain('teste:vencido');
    expect(await limparLimitesVencidos(agora)).toBe(0);
    expect(await chaves()).toEqual(depois);
  });

  it('BASE-47 o Prisma grava o instante certo mesmo com o servidor em outro fuso, e a limpeza compara com ele', async () => {
    const instante = new Date('2026-12-22T12:00:00Z');
    await obterPrisma().limites_requisicao.create({
      data: { chave: 'teste:fuso', contagem: 1, janela_inicio: instante, janela_fim: instante },
    });
    const [linha] = await obterPrisma().$queryRaw<{ segundos: number }[]>`
      SELECT extract(epoch FROM janela_fim)::float8 AS segundos FROM limites_requisicao WHERE chave = 'teste:fuso'`;
    expect(linha?.segundos).toBe(instante.getTime() / 1000);
    expect(await limparLimitesVencidos(new Date('2026-12-22T11:59:59Z'))).toBe(0);
    expect(await limparLimitesVencidos(new Date('2026-12-22T12:00:00Z'))).toBe(1);
  });
});
