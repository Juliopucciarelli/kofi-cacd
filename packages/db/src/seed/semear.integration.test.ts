import { describe, expect, it } from 'vitest';
import { obterPrisma } from '../cliente.ts';
import { semear } from './semear.ts';

// Valores esperados copiados da base kofi em 2026-12-21: [código, preço cheio, ativo]. Só os Passaportes
// ficam ativos (AD-019, PLANOS-14); as colunas de 12x fixo, cartão fixo e parcelas saíram (PLANOS-18, Q15).
const PRECOS_DA_KOFI = [
  ['PASSAPORTE_INICIANTE', 100000, true],
  ['PASSAPORTE_AVANCADO', 126000, true],
  ['AVULSO_QUESTOES', 45000, false],
  ['AVULSO_APOSTILAS', 49000, false],
  ['AVULSO_FLASHCARDS', 19000, false],
  ['AVULSO_DISCURSIVAS', 42000, false],
  ['AVULSO_ATUALIDADES', 29000, false],
  ['AVULSO_SIM_INI_CICLO', 29000, false],
  ['AVULSO_SIM_ADV_CICLO', 29000, false],
  ['AVULSO_IDIOMAS_4', 36000, false],
  ['AVULSO_IDIOMA_1', 12000, false],
  ['AVULSO_SIM_UNIT', 2500, false],
] as const;

const FERIADOS = ['01-01', '03-26', '04-21', '05-01', '09-07', '10-12', '11-02', '11-15', '11-20', '12-25'].map((dia) => `2027-${dia}`);

async function contagens() {
  const prisma = obterPrisma();
  return {
    concursos: await prisma.concursos.count(),
    bancas: await prisma.bancas.count(),
    editais: await prisma.editais.count(),
    precos: await prisma.planos_precos.count(),
    configuracoes: await prisma.configuracoes.count(),
    feriados: await prisma.feriados.count(),
  };
}

describe('pnpm db:seed', () => {
  it('BASE-22 carrega concursos, bancas, edital 2026, preços, parâmetros e feriados de 2027 numa base vazia', async () => {
    const prisma = obterPrisma();
    await semear(prisma);

    expect(await contagens()).toEqual({ concursos: 2, bancas: 4, editais: 1, precos: 12, configuracoes: 18, feriados: 10 });
    expect((await prisma.concursos.findMany({ orderBy: { sigla: 'asc' } })).map((c) => c.sigla)).toEqual(['CACD', 'TJSP_ESCREVENTE']);
    expect((await prisma.bancas.findMany({ orderBy: { sigla: 'asc' } })).map((b) => b.sigla)).toEqual(['CEBRASPE', 'IADES', 'KOFI', 'VUNESP']);

    const edital = await prisma.editais.findFirstOrThrow({ include: { concursos: true, bancas: true } });
    expect([edital.numero, edital.concursos.sigla, edital.bancas?.sigla, edital.proxima_prova]).toEqual(['2026', 'CACD', 'CEBRASPE', true]);

    const precos = await prisma.planos_precos.findMany({ include: { concursos: true } });
    const lidos = precos.map((p) => [p.produto_codigo, p.preco_vista_centavos, p.ativo]);
    expect(lidos).toEqual(expect.arrayContaining(PRECOS_DA_KOFI.map((linha) => [...linha])));
    expect(precos.every((p) => p.concursos.sigla === 'CACD' && p.duracao_dias === 365)).toBe(true);

    const feriados = await prisma.feriados.findMany({ orderBy: { data_feriado: 'asc' } });
    expect(feriados.map((f) => f.data_feriado.toISOString().slice(0, 10))).toEqual(FERIADOS);

    const faixas = await prisma.configuracoes.findFirstOrThrow({ where: { chave: 'faixas_cortes_pct' }, include: { concursos: true } });
    expect([faixas.valor_json, faixas.concursos?.sigla]).toEqual([{ A: 40, B: 60, C: 75 }, 'CACD']);
  });

  it('BASE-23 rodar de novo mantém o preço e o parâmetro alterados e não duplica linhas', async () => {
    const prisma = obterPrisma();
    await semear(prisma);
    const antes = await contagens();
    await prisma.planos_precos.updateMany({ where: { produto_codigo: 'AVULSO_SIM_UNIT' }, data: { preco_vista_centavos: 1990 } });
    await prisma.configuracoes.updateMany({ where: { chave: 'free_apostilas' }, data: { valor_json: 12 } });
    await prisma.configuracoes.updateMany({ where: { chave: 'faixas_cortes_pct' }, data: { valor_json: { A: 35, B: 55, C: 70 } } });

    await semear(prisma);

    expect(await contagens()).toEqual(antes);
    expect((await prisma.planos_precos.findFirstOrThrow({ where: { produto_codigo: 'AVULSO_SIM_UNIT' } })).preco_vista_centavos).toBe(1990);
    expect((await prisma.configuracoes.findFirstOrThrow({ where: { chave: 'free_apostilas' } })).valor_json).toBe(12);
    expect((await prisma.configuracoes.findFirstOrThrow({ where: { chave: 'faixas_cortes_pct' } })).valor_json).toEqual({ A: 35, B: 55, C: 70 });
  });
});
