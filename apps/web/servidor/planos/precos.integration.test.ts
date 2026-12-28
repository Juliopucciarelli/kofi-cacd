import { readFileSync } from 'node:fs';
import { obterPrisma, semear } from '@kofi/db';
import { beforeAll, describe, expect, it } from 'vitest';
import { GET } from '../../app/api/v1/admin/planos/route';
import { criarAluno, darLicenca, idDoCacd } from '../../teste/acesso';
import { entrarComo, usarAmbienteWebDeTeste } from '../../teste/sessao';
import { lerPrecosDoAdmin } from './precos';

const MIGRATION = new URL('../../../../packages/db/prisma/migrations/10_planos_precos_onda1/migration.sql', import.meta.url);

/** O `UPDATE` dos avulsos da migration, como ela roda nas bases `kofi` e de teste. */
const desativarAvulsos = () => {
  const comando = readFileSync(MIGRATION, 'utf8')
    .split(';')
    .map((trecho) => trecho.trim())
    .find((trecho) => trecho.startsWith('UPDATE planos_precos'));
  if (!comando) throw new Error('a migration não tem o UPDATE dos avulsos');
  return obterPrisma().$executeRawUnsafe(comando);
};

let admin: string;
let cacdId: string;

async function lerPorRota(busca: Record<string, string>, cookie: string | null = admin) {
  const url = `http://localhost:3000/api/v1/admin/planos?${new URLSearchParams(busca)}`;
  const resposta = await GET(new Request(url, { headers: cookie ? { cookie } : {} }), { params: Promise.resolve({}) });
  return { status: resposta.status, corpo: (await resposta.json()) as Record<string, unknown> };
}

beforeAll(async () => {
  await semear(obterPrisma());
  usarAmbienteWebDeTeste();
  ({ cookie: admin } = await entrarComo('admin', 'admin-planos@kofi.test'));
  cacdId = await idDoCacd();
});

describe('preços dos Passaportes do Admin', () => {
  it('PLANOS-01 a página traz só os 2 Passaportes do concurso escolhido, com o preço cheio gravado e o desconto do Pix dele', async () => {
    const { concursos, precos } = await lerPrecosDoAdmin(cacdId);
    expect(concursos.map(({ sigla }) => sigla)).toEqual(expect.arrayContaining(['CACD', 'TJSP_ESCREVENTE']));
    expect(precos).toEqual({
      concurso: { id: cacdId, nome: 'CACD — Concurso de Admissão à Carreira de Diplomata (IRBr)' },
      planos: [
        { codigo: 'PASSAPORTE_INICIANTE', nome: 'Passaporte Iniciante Anual', precoCentavos: 100_000 },
        { codigo: 'PASSAPORTE_AVANCADO', nome: 'Passaporte Avançado Anual', precoCentavos: 126_000 },
      ],
      descontoPixPontosBase: 0,
    });
  });

  it('PLANOS-01 a rota de leitura devolve os mesmos preços, e um concurso que não existe dá 404', async () => {
    const { status, corpo } = await lerPorRota({ concursoId: cacdId });
    expect([status, corpo]).toEqual([200, (await lerPrecosDoAdmin(cacdId)).precos]);
    const inexistente = await lerPorRota({ concursoId: '01900000-0000-7000-8000-0000000000ff' });
    expect([inexistente.status, inexistente.corpo]).toEqual([404, { erro: expect.objectContaining({ codigo: 'nao_encontrado' }) }]);
  });

  it('PLANOS-13 sem sessão a leitura responde 401 e com sessão de aluno 403, sem nenhum preço na resposta', async () => {
    const aluno = await entrarComo('aluno', 'aluno-planos@kofi.test');
    const respostas = [await lerPorRota({ concursoId: cacdId }, null), await lerPorRota({ concursoId: cacdId }, aluno.cookie)];
    expect(respostas.map(({ status, corpo }) => [status, Object.keys(corpo), (corpo.erro as { codigo?: string } | undefined)?.codigo])).toEqual([
      [401, ['erro'], 'nao_autenticado'],
      [403, ['erro'], 'sem_permissao'],
    ]);
  });

  it('PLANOS-16 o CACD fica com R$ 1.000,00 e R$ 1.260,00 de preço cheio e 0% de desconto, então o Pix é o preço cheio', async () => {
    const concurso = await obterPrisma().concursos.findUniqueOrThrow({ where: { id: cacdId }, select: { desconto_pix_pontos_base: true } });
    const precos = await obterPrisma().planos_precos.findMany({ where: { concurso_id: cacdId, tipo_produto: 'passaporte' }, orderBy: { produto_codigo: 'asc' } });
    expect(precos.map((p) => [p.produto_codigo, p.preco_vista_centavos, p.ativo])).toEqual([
      ['PASSAPORTE_AVANCADO', 126_000, true],
      ['PASSAPORTE_INICIANTE', 100_000, true],
    ]);
    expect(concurso.desconto_pix_pontos_base).toBe(0);
  });
});

describe('migration 10_planos_precos_onda1', () => {
  it('PLANOS-18 planos_precos fica sem as colunas de 12x fixo, cartão fixo e parcelas, e a tabela de acréscimo não existe', async () => {
    const colunas = await obterPrisma().$queryRaw<{ coluna: string }[]>`
      SELECT column_name AS coluna FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'planos_precos'`;
    const tabelas = await obterPrisma().$queryRaw<{ tabela: string }[]>`
      SELECT table_name AS tabela FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'parcelamento_acrescimos'`;
    expect(colunas.map(({ coluna }) => coluna)).toEqual(expect.arrayContaining(['preco_vista_centavos', 'ativo']));
    expect(colunas.filter(({ coluna }) => ['preco_12x_fixo_centavos', 'preco_cartao_fixo_centavos', 'parcelas_max'].includes(coluna))).toEqual([]);
    expect(tabelas).toEqual([]);
  });

  it('PLANOS-14 a carga inicial grava os 10 avulsos do CACD inativos e os 2 Passaportes ativos, sem apagar linha', async () => {
    const produtos = await obterPrisma().planos_precos.findMany({ where: { concurso_id: cacdId }, select: { tipo_produto: true, ativo: true } });
    expect(produtos).toHaveLength(12);
    expect(produtos.filter((p) => p.tipo_produto !== 'passaporte').map((p) => p.ativo)).toEqual(Array(10).fill(false));
    expect(produtos.filter((p) => p.tipo_produto === 'passaporte').map((p) => p.ativo)).toEqual([true, true]);
  });

  it('PLANOS-14 a migration desativa os avulsos ativos de todo concurso e deixa os Passaportes e as linhas como estão', async () => {
    const prisma = obterPrisma();
    const { id: concursoId } = await prisma.concursos.create({ data: { sigla: 'ONDA1_MIG', nome: 'Concurso da migration' } });
    const base = { concurso_id: concursoId, duracao_dias: 365, ativo: true };
    await prisma.planos_precos.createMany({
      data: [
        { ...base, produto_codigo: 'PASSAPORTE_INICIANTE', tipo_produto: 'passaporte', nome_exibicao: 'Passaporte', preco_vista_centavos: 90_000 },
        { ...base, produto_codigo: 'AVULSO_QUESTOES', tipo_produto: 'avulso_modulo', nome_exibicao: 'Questões', preco_vista_centavos: 40_000 },
        { ...base, produto_codigo: 'AVULSO_SIM_UNIT', tipo_produto: 'avulso_simulado_unit', nome_exibicao: 'Simulado', preco_vista_centavos: 2_500 },
      ],
    });

    await desativarAvulsos();

    const depois = await prisma.planos_precos.findMany({ where: { concurso_id: concursoId }, orderBy: { produto_codigo: 'asc' } });
    expect(depois.map((p) => [p.produto_codigo, p.preco_vista_centavos, p.ativo])).toEqual([
      ['AVULSO_QUESTOES', 40_000, false],
      ['AVULSO_SIM_UNIT', 2_500, false],
      ['PASSAPORTE_INICIANTE', 90_000, true],
    ]);
  });

  it('PLANOS-15 desativar os avulsos não muda as assinaturas já gravadas deles', async () => {
    const prisma = obterPrisma();
    const aluno = await criarAluno('aluno-avulso-planos@kofi.test');
    await prisma.planos_precos.updateMany({ where: { concurso_id: cacdId, produto_codigo: 'AVULSO_APOSTILAS' }, data: { ativo: true } });
    await darLicenca({ usuarioId: aluno, concursoId: cacdId, produto: 'AVULSO_APOSTILAS' });
    const antes = await prisma.assinaturas.findMany({ where: { usuario_id: aluno } });

    await desativarAvulsos();

    expect(antes).toHaveLength(1);
    expect(await prisma.assinaturas.findMany({ where: { usuario_id: aluno } })).toEqual(antes);
    expect((await prisma.planos_precos.findFirstOrThrow({ where: { concurso_id: cacdId, produto_codigo: 'AVULSO_APOSTILAS' } })).ativo).toBe(false);
  });
});
