import { readFileSync } from 'node:fs';
import { obterPrisma, semear } from '@kofi/db';
import { beforeAll, describe, expect, it } from 'vitest';
import { GET, PUT } from '../../app/api/v1/admin/planos/route';
import { criarAluno, darLicenca, idDoCacd } from '../../teste/acesso';
import { entrarComo, usarAmbienteWebDeTeste } from '../../teste/sessao';
import { listarAuditoriaDaTela } from '../admins/listar-auditoria';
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
let adminId: string;
let cacdId: string;

const ROTA = 'http://localhost:3000/api/v1/admin/planos';

/** A resposta da rota, com o status e o corpo lido. */
async function respostaDe(resposta: Response) {
  return { status: resposta.status, corpo: (await resposta.json()) as Record<string, unknown> };
}

async function lerPorRota(busca: Record<string, string>, cookie: string | null = admin) {
  const url = `${ROTA}?${new URLSearchParams(busca)}`;
  return respostaDe(await GET(new Request(url, { headers: cookie ? { cookie } : {} }), { params: Promise.resolve({}) }));
}

async function salvarPorRota(corpo: Record<string, unknown>, cookie: string | null = admin) {
  const headers = { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) };
  return respostaDe(await PUT(new Request(ROTA, { method: 'PUT', headers, body: JSON.stringify(corpo) }), { params: Promise.resolve({}) }));
}

/** Um concurso só dos testes de salvamento, com os 2 Passaportes a R$ 900,00 e R$ 1.100,00. */
async function concursoComPassaportes(sigla: string): Promise<string> {
  const prisma = obterPrisma();
  const { id } = await prisma.concursos.create({ data: { sigla, nome: `Concurso ${sigla}` } });
  const base = { concurso_id: id, tipo_produto: 'passaporte', duracao_dias: 365, ativo: true };
  await prisma.planos_precos.createMany({
    data: [
      { ...base, produto_codigo: 'PASSAPORTE_INICIANTE', nome_exibicao: 'Iniciante', preco_vista_centavos: 90_000 },
      { ...base, produto_codigo: 'PASSAPORTE_AVANCADO', nome_exibicao: 'Avançado', preco_vista_centavos: 110_000 },
    ],
  });
  return id;
}

/** Os preços gravados dos 2 Passaportes, Avançado e Iniciante, e as linhas de auditoria de preço. */
async function gravados(concursoId: string) {
  const prisma = obterPrisma();
  const planos = await prisma.planos_precos.findMany({ where: { concurso_id: concursoId }, orderBy: { produto_codigo: 'asc' } });
  const auditoria = await prisma.auditoria.findMany({ where: { acao: 'planos.preco_alterado', entidade_id: { in: planos.map((p) => p.id) } } });
  return { precos: planos.map((p) => p.preco_vista_centavos), auditoria };
}

beforeAll(async () => {
  await semear(obterPrisma());
  usarAmbienteWebDeTeste();
  ({ cookie: admin, usuarioId: adminId } = await entrarComo('admin', 'admin-planos@kofi.test'));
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

describe('salvamento do preço cheio', () => {
  it('PLANOS-04 o preço cheio enviado em centavos fica gravado no plano e a rota devolve os preços do concurso', async () => {
    const concursoId = await concursoComPassaportes('PLANOS_04');

    const { status, corpo } = await salvarPorRota({ concursoId, precoIniciante: 107_880 });

    expect(status).toBe(200);
    expect(corpo.planos).toEqual([
      { codigo: 'PASSAPORTE_INICIANTE', nome: 'Passaporte Iniciante Anual', precoCentavos: 107_880 },
      { codigo: 'PASSAPORTE_AVANCADO', nome: 'Passaporte Avançado Anual', precoCentavos: 110_000 },
    ]);
    expect((await gravados(concursoId)).precos).toEqual([110_000, 107_880]);
  });

  it('PLANOS-06 preço zero, negativo, acima de R$ 100.000,00, com fração de centavo ou vazio num plano que existe dá 400 e nada do envio é gravado', async () => {
    const concursoId = await concursoComPassaportes('PLANOS_06');
    const invalidos = [0, -100, 10_000_001, 1_000.5, '1000', null];

    const respostas = [];
    for (const precoIniciante of invalidos) respostas.push(await salvarPorRota({ concursoId, precoAvancado: 120_000, precoIniciante }));

    expect(respostas.map(({ status, corpo }) => [status, (corpo.erro as { codigo: string }).codigo])).toEqual(invalidos.map(() => [400, 'entrada_invalida']));
    expect(await gravados(concursoId)).toEqual({ precos: [110_000, 90_000], auditoria: [] });
  });

  it('PLANOS-06 as bordas R$ 0,01 e R$ 100.000,00 são aceitas', async () => {
    const concursoId = await concursoComPassaportes('PLANOS_06_BORDA');
    const { status } = await salvarPorRota({ concursoId, precoIniciante: 10_000_000, precoAvancado: 1 });
    expect([status, (await gravados(concursoId)).precos]).toEqual([200, [1, 10_000_000]]);
  });

  it('PLANOS-08 cada preço mudado grava uma linha de auditoria com o Admin, o valor anterior e o novo, e a tela de auditoria a mostra como "Preço do plano alterado"', async () => {
    const concursoId = await concursoComPassaportes('PLANOS_08');

    await salvarPorRota({ concursoId, precoIniciante: 95_000, precoAvancado: 130_000 });

    const { auditoria } = await gravados(concursoId);
    const resumo = auditoria.map((linha) => [linha.ator_id, linha.entidade, linha.antes_json, linha.depois_json, linha.created_at instanceof Date]);
    expect(resumo).toEqual(
      expect.arrayContaining([
        [adminId, 'planos_precos', { codigo: 'PASSAPORTE_INICIANTE', concurso: 'PLANOS_08', preco_vista_centavos: 90_000 }, { codigo: 'PASSAPORTE_INICIANTE', concurso: 'PLANOS_08', preco_vista_centavos: 95_000 }, true],
        [adminId, 'planos_precos', { codigo: 'PASSAPORTE_AVANCADO', concurso: 'PLANOS_08', preco_vista_centavos: 110_000 }, { codigo: 'PASSAPORTE_AVANCADO', concurso: 'PLANOS_08', preco_vista_centavos: 130_000 }, true],
      ]),
    );
    expect(resumo).toHaveLength(2);
    const tela = await listarAuditoriaDaTela(undefined);
    expect(tela.linhas.filter((linha) => linha.acao === 'Preço do plano alterado').map((linha) => linha.alvo)).toEqual(
      expect.arrayContaining(['PASSAPORTE_INICIANTE', 'PASSAPORTE_AVANCADO']),
    );
  });

  it('PLANOS-13 o salvamento sem sessão dá 401 e com sessão de aluno 403, e nenhum preço muda', async () => {
    const concursoId = await concursoComPassaportes('PLANOS_13');
    const { cookie: aluno } = await entrarComo('aluno', 'aluno-salva-planos@kofi.test');

    const semSessao = await salvarPorRota({ concursoId, precoIniciante: 1 }, null);
    const comAluno = await salvarPorRota({ concursoId, precoIniciante: 1 }, aluno);

    expect([semSessao.status, comAluno.status]).toEqual([401, 403]);
    expect([semSessao.corpo.planos, comAluno.corpo.planos]).toEqual([undefined, undefined]);
    expect(await gravados(concursoId)).toEqual({ precos: [110_000, 90_000], auditoria: [] });
  });
});

/** O desconto gravado do concurso e as linhas de auditoria do desconto dele. */
async function descontoGravado(concursoId: string) {
  const prisma = obterPrisma();
  const { desconto_pix_pontos_base: desconto } = await prisma.concursos.findUniqueOrThrow({ where: { id: concursoId } });
  const auditoria = await prisma.auditoria.findMany({ where: { acao: 'concursos.desconto_pix_alterado', entidade_id: concursoId } });
  return { desconto, auditoria };
}

describe('salvamento do desconto do Pix', () => {
  it('PLANOS-05 o desconto enviado fica gravado no concurso escolhido, vale para os 2 Passaportes dele e não muda o de outro concurso', async () => {
    const concursoId = await concursoComPassaportes('PLANOS_05');

    const { status, corpo } = await salvarPorRota({ concursoId, descontoPixPontosBase: 725 });

    expect([status, corpo.descontoPixPontosBase]).toEqual([200, 725]);
    expect((await descontoGravado(concursoId)).desconto).toBe(725);
    expect((await descontoGravado(cacdId)).desconto).toBe(0);
    expect((await gravados(concursoId)).precos).toEqual([110_000, 90_000]);
  });

  it('PLANOS-07 desconto negativo, acima de 50%, com mais de 2 casas ou vazio dá 400 e nada do envio é gravado', async () => {
    const concursoId = await concursoComPassaportes('PLANOS_07');
    const invalidos = [-1, 5001, 72.5, '725', null];

    const respostas = [];
    for (const descontoPixPontosBase of invalidos) respostas.push(await salvarPorRota({ concursoId, precoIniciante: 95_000, descontoPixPontosBase }));

    expect(respostas.map(({ status }) => status)).toEqual(invalidos.map(() => 400));
    expect(await descontoGravado(concursoId)).toEqual({ desconto: 0, auditoria: [] });
    expect(await gravados(concursoId)).toEqual({ precos: [110_000, 90_000], auditoria: [] });
  });

  it('PLANOS-07 as bordas 0% e 50% são aceitas', async () => {
    const concursoId = await concursoComPassaportes('PLANOS_07_BORDA');
    const respostas = [await salvarPorRota({ concursoId, descontoPixPontosBase: 5000 }), await salvarPorRota({ concursoId, descontoPixPontosBase: 0 })];
    expect(respostas.map(({ status, corpo }) => [status, corpo.descontoPixPontosBase])).toEqual([
      [200, 5000],
      [200, 0],
    ]);
  });

  it('PLANOS-08 o desconto mudado grava uma linha de auditoria com o Admin, o valor anterior e o novo, e a tela a mostra como "Desconto do Pix alterado"', async () => {
    const concursoId = await concursoComPassaportes('PLANOS_08_PIX');

    await salvarPorRota({ concursoId, descontoPixPontosBase: 1000 });

    const { auditoria } = await descontoGravado(concursoId);
    expect(auditoria.map((linha) => [linha.ator_id, linha.entidade, linha.antes_json, linha.depois_json])).toEqual([
      [adminId, 'concursos', { codigo: 'PLANOS_08_PIX', desconto_pix_pontos_base: 0 }, { codigo: 'PLANOS_08_PIX', desconto_pix_pontos_base: 1000 }],
    ]);
    const tela = await listarAuditoriaDaTela(undefined);
    expect(tela.linhas.filter((linha) => linha.acao === 'Desconto do Pix alterado').map((linha) => linha.alvo)).toContain('PLANOS_08_PIX');
  });
});

describe('salvamento só do que mudou', () => {
  it('PLANOS-09 salvar os valores iguais aos gravados não regrava o plano nem o concurso e não cria auditoria', async () => {
    const concursoId = await concursoComPassaportes('PLANOS_09');
    const prisma = obterPrisma();
    const linhasAntes = await prisma.planos_precos.findMany({ where: { concurso_id: concursoId }, orderBy: { produto_codigo: 'asc' } });

    const { status } = await salvarPorRota({ concursoId, precoIniciante: 90_000, precoAvancado: 110_000, descontoPixPontosBase: 0 });

    expect(status).toBe(200);
    expect(await prisma.planos_precos.findMany({ where: { concurso_id: concursoId }, orderBy: { produto_codigo: 'asc' } })).toEqual(linhasAntes);
    expect((await gravados(concursoId)).auditoria).toEqual([]);
    expect((await descontoGravado(concursoId)).auditoria).toEqual([]);
  });

  it('PLANOS-10 mudar o preço e o desconto não altera os pagamentos nem as assinaturas já gravados', async () => {
    const prisma = obterPrisma();
    const concursoId = await concursoComPassaportes('PLANOS_10');
    const aluno = await criarAluno('aluno-vendido-planos@kofi.test');
    await darLicenca({ usuarioId: aluno, concursoId, produto: 'PASSAPORTE_INICIANTE' });
    const assinatura = await prisma.assinaturas.findFirstOrThrow({ where: { usuario_id: aluno } });
    await prisma.pagamentos.create({
      data: { usuario_id: aluno, concurso_id: concursoId, assinatura_id: assinatura.id, meio_pagamento: 'pix', valor_bruto_centavos: 90_000, valor_liquido_centavos: 90_000, status: 'confirmado' },
    });
    const pagamentosAntes = await prisma.pagamentos.findMany({ where: { usuario_id: aluno } });

    expect((await salvarPorRota({ concursoId, precoIniciante: 150_000, descontoPixPontosBase: 1000 })).status).toBe(200);

    expect(await prisma.pagamentos.findMany({ where: { usuario_id: aluno } })).toEqual(pagamentosAntes);
    expect(await prisma.assinaturas.findMany({ where: { usuario_id: aluno } })).toEqual([assinatura]);
  });

  it('PLANOS-12 dois salvamentos do mesmo preço gravam o último, e a auditoria do último tem como anterior o valor do primeiro', async () => {
    const concursoId = await concursoComPassaportes('PLANOS_12');

    await salvarPorRota({ concursoId, precoIniciante: 95_000 });
    await salvarPorRota({ concursoId, precoIniciante: 97_000 });
    // Ao mesmo tempo, a trava do concurso põe os dois em fila: cada anterior é o valor gravado pelo outro.
    await Promise.all([salvarPorRota({ concursoId, precoIniciante: 98_000 }), salvarPorRota({ concursoId, precoIniciante: 99_000 })]);

    // O `created_at` é o início de cada transação, então a ordem sai da cadeia de valores: cada anterior é o novo de outra linha.
    const { precos, auditoria } = await gravados(concursoId);
    const valor = (lado: unknown) => (lado as { preco_vista_centavos: number }).preco_vista_centavos;
    const proximo = new Map(auditoria.map((linha) => [valor(linha.antes_json), valor(linha.depois_json)]));
    const cadeia = [90_000];
    for (let atual = proximo.get(90_000); atual !== undefined; atual = proximo.get(atual)) cadeia.push(atual);
    expect(auditoria).toHaveLength(4);
    expect(cadeia.slice(0, 3)).toEqual([90_000, 95_000, 97_000]);
    expect([cadeia.length, cadeia.slice(3).sort()]).toEqual([5, [98_000, 99_000]]);
    expect(precos[1]).toBe(cadeia[4]);
  });

  it('PLANOS-19 um campo que não veio no envio não é lido nem gravado, mesmo que outro Admin o tenha mudado depois que a tela abriu', async () => {
    const concursoId = await concursoComPassaportes('PLANOS_19');
    const { cookie: outroAdmin } = await entrarComo('admin', 'outro-admin-planos@kofi.test');

    await salvarPorRota({ concursoId, precoAvancado: 120_000, descontoPixPontosBase: 500 }, outroAdmin);
    const { status, corpo } = await salvarPorRota({ concursoId, precoIniciante: 95_000 });

    expect(status).toBe(200);
    expect([(await gravados(concursoId)).precos, (await descontoGravado(concursoId)).desconto, corpo.descontoPixPontosBase]).toEqual([[120_000, 95_000], 500, 500]);
  });
});

describe('concurso sem os Passaportes', () => {
  /** Um concurso novo, sem planos e sem desconto gravado. */
  const concursoSemPlanos = async (sigla: string) => (await obterPrisma().concursos.create({ data: { sigla, nome: `Concurso ${sigla}` } })).id;

  it('PLANOS-11 mostra os 2 Passaportes com o preço vazio e o desconto 0, e salvar com os preços vazios não cria plano', async () => {
    const concursoId = await concursoSemPlanos('PLANOS_11');

    const { precos } = await lerPrecosDoAdmin(concursoId);
    const { status } = await salvarPorRota({ concursoId, precoIniciante: null, precoAvancado: null });

    expect([precos?.planos.map((plano) => plano.precoCentavos), precos?.descontoPixPontosBase, status]).toEqual([[null, null], 0, 200]);
    expect(await gravados(concursoId)).toEqual({ precos: [], auditoria: [] });
  });

  it('PLANOS-17 salvar o preço de um Passaporte que o concurso não tem cria o plano anual, ativo, com a auditoria sem valor anterior', async () => {
    const concursoId = await concursoSemPlanos('PLANOS_17');

    const { corpo } = await salvarPorRota({ concursoId, precoIniciante: 80_000 });

    const planos = await obterPrisma().planos_precos.findMany({ where: { concurso_id: concursoId } });
    expect(planos.map((p) => [p.produto_codigo, p.tipo_produto, p.nome_exibicao, p.duracao_dias, p.ativo, p.preco_vista_centavos])).toEqual([
      ['PASSAPORTE_INICIANTE', 'passaporte', 'Passaporte Iniciante Anual (365 dias)', 365, true, 80_000],
    ]);
    expect((corpo.planos as { precoCentavos: number | null }[]).map((plano) => plano.precoCentavos)).toEqual([80_000, null]);
    const { auditoria } = await gravados(concursoId);
    expect(auditoria.map((linha) => [linha.ator_id, linha.entidade_id, linha.antes_json, linha.depois_json])).toEqual([
      [adminId, planos[0]?.id, null, { codigo: 'PASSAPORTE_INICIANTE', concurso: 'PLANOS_17', preco_vista_centavos: 80_000 }],
    ]);
  });

  it('PLANOS-17 o Avançado criado leva o nome "Passaporte Avançado Anual (365 dias)"', async () => {
    const concursoId = await concursoSemPlanos('PLANOS_17_AV');
    await salvarPorRota({ concursoId, precoAvancado: 120_000 });
    const plano = await obterPrisma().planos_precos.findFirstOrThrow({ where: { concurso_id: concursoId } });
    expect([plano.produto_codigo, plano.nome_exibicao, plano.preco_vista_centavos]).toEqual(['PASSAPORTE_AVANCADO', 'Passaporte Avançado Anual (365 dias)', 120_000]);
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
