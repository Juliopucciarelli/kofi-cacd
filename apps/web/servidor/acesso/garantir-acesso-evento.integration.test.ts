import { ErroDominio, gerarId } from '@kofi/core';
import { obterPrisma, semear } from '@kofi/db';
import { definirCapturador } from '@kofi/integracoes';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { criarAluno, idDoCacd } from '../../teste/acesso';
import { garantirAcesso } from './garantir-acesso';
import { recursoDaApostila } from './recursos';

// A gravação do evento falha sempre neste arquivo; o resto do @kofi/db é o real.
vi.mock('@kofi/db', async (original) => ({
  ...(await original<typeof import('@kofi/db')>()),
  inserirEventoProduto: vi.fn(async () => {
    throw new Error('eventos_produto fora do ar');
  }),
}));

afterAll(() => {
  definirCapturador(() => undefined);
});

beforeAll(async () => {
  await semear(obterPrisma());
});

describe('garantirAcesso com o evento falhando', () => {
  it('ACESSO-40 a recusa sai do mesmo jeito e a falha do evento vai ao Sentry', async () => {
    const capturar = vi.fn();
    definirCapturador(capturar);
    const concurso = await idDoCacd();
    const usuarioId = await criarAluno('acesso40@kofi.test');
    for (let i = 0; i < 8; i += 1) await garantirAcesso({ usuarioId, recurso: recursoDaApostila({ id: gerarId(), concurso_id: concurso }) });

    const erro = await garantirAcesso({ usuarioId, recurso: recursoDaApostila({ id: gerarId(), concurso_id: concurso }) }).catch((e: unknown) => e);
    expect(erro).toBeInstanceOf(ErroDominio);
    expect([(erro as ErroDominio).codigo, (erro as ErroDominio).detalhes]).toEqual(['sem_acesso', { motivo: 'cota_free_esgotada', ponto: 'apostila' }]);
    expect(capturar).toHaveBeenCalledTimes(1);
    expect(capturar.mock.calls[0]?.[1]).toEqual({ extra: { evento: 'acesso_recusado' } });
  });
});
