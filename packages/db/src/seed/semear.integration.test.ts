import { describe, expect, it } from 'vitest';
import { obterPrisma } from '../cliente.ts';
import { semear } from './semear.ts';

// Valores esperados copiados da base kofi em 2026-12-21: [código, à vista, 12x fixo, cartão fixo, parcelas].
const PRECOS_DA_KOFI = [
  ['PASSAPORTE_INICIANTE', 100000, 107880, null, 12],
  ['PASSAPORTE_AVANCADO', 126000, 137880, null, 12],
  ['AVULSO_QUESTOES', 45000, 50280, null, 12],
  ['AVULSO_APOSTILAS', 49000, 53880, null, 12],
  ['AVULSO_FLASHCARDS', 19000, 21480, null, 12],
  ['AVULSO_DISCURSIVAS', 42000, 46680, null, 12],
  ['AVULSO_ATUALIDADES', 29000, 32280, null, 12],
  ['AVULSO_SIM_INI_CICLO', 29000, 32280, null, 12],
  ['AVULSO_SIM_ADV_CICLO', 29000, 32280, null, 12],
  ['AVULSO_IDIOMAS_4', 36000, 40680, null, 12],
  ['AVULSO_IDIOMA_1', 12000, null, 13140, 6],
  ['AVULSO_SIM_UNIT', 2500, null, 3000, 1],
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
    const lidos = precos.map((p) => [p.produto_codigo, p.preco_vista_centavos, p.preco_12x_fixo_centavos, p.preco_cartao_fixo_centavos, p.parcelas_max]);
    expect(lidos).toEqual(expect.arrayContaining(PRECOS_DA_KOFI.map((linha) => [...linha])));
    expect(precos.every((p) => p.concursos.sigla === 'CACD' && p.duracao_dias === 365 && p.ativo)).toBe(true);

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
