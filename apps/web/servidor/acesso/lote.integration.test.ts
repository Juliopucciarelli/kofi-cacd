import { gerarId } from '@kofi/core';
import { obterPrisma, semear } from '@kofi/db';
import { beforeAll, describe, expect, it } from 'vitest';
import { consumoDe, criarAluno, idDoCacd } from '../../teste/acesso';
import { garantirAcessoLote } from './garantir-acesso';
import { recursoDaQuestao } from './recursos';

let cacd: string;
let contador = 0;
const emailDoLote = () => `lote${(contador += 1)}@kofi.test`;
const questoes = (quantas: number, origem: 'cacd_oficial' | 'mesma_banca' | 'inedita' = 'mesma_banca') =>
  Array.from({ length: quantas }, () => recursoDaQuestao({ id: gerarId(), concurso_id: cacd, categoria_origem: origem }));
const recusasDe = (usuarioId: string) => obterPrisma().eventos_produto.findMany({ where: { usuario_id: usuarioId, nome_evento: 'acesso_recusado' } });

beforeAll(async () => {
  cacd = await semear(obterPrisma()).then(idDoCacd);
});

describe('garantirAcessoLote', () => {
  it('ACESSO-42 com 38 de 40 contadas, um lote de 5 questões libera as 2 primeiras, tranca as 3 últimas e grava um só evento', async () => {
    const usuarioId = await criarAluno(emailDoLote());
    await garantirAcessoLote({ usuarioId, recursos: questoes(38) });
    const lote = questoes(5);

    const resultado = await garantirAcessoLote({ usuarioId, recursos: lote });

    expect(resultado.liberados).toEqual(lote.slice(0, 2));
    expect(resultado.trancados).toEqual(lote.slice(2).map((recurso) => ({ recurso, motivo: 'cota_free_esgotada' })));
    expect(await consumoDe(usuarioId)).toHaveLength(40);
    const eventos = await recusasDe(usuarioId);
    expect(eventos).toHaveLength(1);
    expect(eventos[0]).toMatchObject({ concurso_id: cacd, ponto_bloqueio: 'questao', metadata_json: { motivo: 'cota_free_esgotada', trancados: 3 } });
  });

  it('ACESSO-42 no lote misto, a cacd_oficial volta trancada com o seu motivo e as outras origens abrem', async () => {
    const usuarioId = await criarAluno(emailDoLote());
    const [oficial, banca, inedita] = [...questoes(1, 'cacd_oficial'), ...questoes(1), ...questoes(1, 'inedita')];
    const resultado = await garantirAcessoLote({ usuarioId, recursos: [oficial, banca, inedita] as NonNullable<typeof oficial>[] });
    expect(resultado).toEqual({ liberados: [banca, inedita], trancados: [{ recurso: oficial, motivo: 'cacd_oficial' }] });
    expect((await consumoDe(usuarioId)).map((linha) => linha.recurso).sort()).toEqual(['questao_inedita', 'questao_mesma_banca']);
    expect(await recusasDe(usuarioId)).toHaveLength(1);
  });

  it('ACESSO-42 o lote que cabe inteiro na cota não grava evento de recusa', async () => {
    const usuarioId = await criarAluno(emailDoLote());
    const lote = questoes(10);
    expect(await garantirAcessoLote({ usuarioId, recursos: lote })).toEqual({ liberados: lote, trancados: [] });
    expect(await recusasDe(usuarioId)).toHaveLength(0);
  });
});
