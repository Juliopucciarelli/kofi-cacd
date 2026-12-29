import { randomUUID } from 'node:crypto';
import { obterPrisma, semear } from '@kofi/db';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { darLicenca, idDoCacd } from '../../../../../teste/acesso';
import { postarELer } from '../../../../../teste/raiox';
import { entrarComo, usarAmbienteWebDeTeste } from '../../../../../teste/sessao';
import { salvarPrecosDoAdmin } from '../../../../../servidor/planos/precos';
import { POST as escolher } from '../../concurso/route';
import { POST as abrir } from './route';

// A gravação do evento pode ser forçada a falhar (CHECKOUT-19); nos outros casos é a de verdade.
const falhaDoEvento = vi.hoisted(() => ({ ligada: false }));
vi.mock('@kofi/db', async (original) => {
  const real = await original<typeof import('@kofi/db')>();
  return {
    ...real,
    inserirEventoProduto: async (...args: Parameters<typeof real.inserirEventoProduto>) => {
      if (falhaDoEvento.ligada) throw new Error('falha simulada do evento');
      return real.inserirEventoProduto(...args);
    },
  };
});

const CAMINHO = '/api/v1/destravamento/aberturas';
const CORPO = { pontoBloqueio: 'cabecalho_upgrade' };

let cacd: string;
let admin: string;

/** Aluno com o CACD escolhido, como o layout deixa. */
async function alunoNoCacd(email: string) {
  const sessao = await entrarComo('aluno', email);
  await obterPrisma().usuarios.update({ where: { id: sessao.usuarioId }, data: { concurso_escolhido_id: cacd } });
  return sessao;
}

const precos = (iniciante: number | null, avancado: number | null, desconto: number) =>
  salvarPrecosDoAdmin({ concursoId: cacd, precoIniciante: iniciante, precoAvancado: avancado, descontoPixPontosBase: desconto }, { id: admin, ip: null });

beforeAll(async () => {
  usarAmbienteWebDeTeste();
  await semear(obterPrisma());
  cacd = await idDoCacd();
  admin = (await entrarComo('admin', 'checkout-admin@kofi.test')).usuarioId;
});

beforeEach(async () => {
  usarAmbienteWebDeTeste();
  falhaDoEvento.ligada = false;
  await precos(100_000, 126_000, 1000);
  // Avulsos ativos de propósito: nem assim entram na oferta (CHECKOUT-16).
  await obterPrisma().planos_precos.updateMany({ where: { concurso_id: cacd }, data: { ativo: true } });
});

describe('POST /api/v1/destravamento/aberturas', () => {
  it('CHECKOUT-09 CHECKOUT-10 CHECKOUT-12 o aluno sem Passaporte recebe os 2 Passaportes do concurso escolhido, com o Pix calculado no servidor', async () => {
    const { cookie } = await alunoNoCacd('checkout10@kofi.test');

    expect(await postarELer(abrir, CAMINHO, CORPO, cookie)).toEqual({
      status: 200,
      corpo: {
        passaportes: [
          { codigo: 'PASSAPORTE_INICIANTE', precoCentavos: 100_000, precoPixCentavos: 90_000 },
          { codigo: 'PASSAPORTE_AVANCADO', precoCentavos: 126_000, precoPixCentavos: 113_400 },
        ],
        avisoUpgradeProporcional: false,
      },
    });
  });

  it('CHECKOUT-11 o aluno com Iniciante recebe só o Avançado, pelo preço cheio, com o aviso do upgrade proporcional', async () => {
    const { cookie, usuarioId } = await alunoNoCacd('checkout11@kofi.test');
    await darLicenca({ usuarioId, concursoId: cacd, produto: 'PASSAPORTE_INICIANTE' });

    expect((await postarELer(abrir, CAMINHO, CORPO, cookie)).corpo).toEqual({
      passaportes: [{ codigo: 'PASSAPORTE_AVANCADO', precoCentavos: 126_000, precoPixCentavos: 113_400 }],
      avisoUpgradeProporcional: true,
    });
  });

  it('CHECKOUT-13 com desconto 0, o preço do Pix é o preço cheio', async () => {
    await precos(100_000, 126_000, 0);
    const { cookie } = await alunoNoCacd('checkout13@kofi.test');

    const { passaportes } = (await postarELer(abrir, CAMINHO, CORPO, cookie)).corpo;
    expect(passaportes).toEqual([
      { codigo: 'PASSAPORTE_INICIANTE', precoCentavos: 100_000, precoPixCentavos: 100_000 },
      { codigo: 'PASSAPORTE_AVANCADO', precoCentavos: 126_000, precoPixCentavos: 126_000 },
    ]);
  });

  it('CHECKOUT-14 depois que o Admin muda o preço e o desconto, a próxima abertura mostra os valores novos', async () => {
    const { cookie } = await alunoNoCacd('checkout14@kofi.test');
    await postarELer(abrir, CAMINHO, CORPO, cookie);

    await precos(107_880, 130_000, 725);

    expect((await postarELer(abrir, CAMINHO, CORPO, cookie)).corpo.passaportes).toEqual([
      { codigo: 'PASSAPORTE_INICIANTE', precoCentavos: 107_880, precoPixCentavos: 100_059 },
      { codigo: 'PASSAPORTE_AVANCADO', precoCentavos: 130_000, precoPixCentavos: 120_575 },
    ]);
  });

  it('CHECKOUT-15 Passaporte inativo não aparece; sem nenhum à venda, a oferta vem vazia', async () => {
    const { cookie } = await alunoNoCacd('checkout15@kofi.test');
    await obterPrisma().planos_precos.updateMany({ where: { concurso_id: cacd, produto_codigo: 'PASSAPORTE_INICIANTE' }, data: { ativo: false } });

    expect((await postarELer(abrir, CAMINHO, CORPO, cookie)).corpo.passaportes.map((p: { codigo: string }) => p.codigo)).toEqual(['PASSAPORTE_AVANCADO']);

    await obterPrisma().planos_precos.updateMany({ where: { concurso_id: cacd, produto_codigo: 'PASSAPORTE_AVANCADO' }, data: { ativo: false } });
    expect((await postarELer(abrir, CAMINHO, CORPO, cookie)).corpo).toEqual({ passaportes: [], avisoUpgradeProporcional: false });
  });

  it('CHECKOUT-15 Passaporte sem preço no concurso não aparece', async () => {
    const outro = (await obterPrisma().concursos.create({ data: { sigla: 'SEMPRECO', nome: 'Sem preço', status: 'ativo' }, select: { id: true } })).id;
    await salvarPrecosDoAdmin({ concursoId: outro, precoAvancado: 50_000 }, { id: admin, ip: null });
    const { cookie, usuarioId } = await entrarComo('aluno', 'checkout15-semprec@kofi.test');
    await obterPrisma().usuarios.update({ where: { id: usuarioId }, data: { concurso_escolhido_id: outro } });

    expect((await postarELer(abrir, CAMINHO, CORPO, cookie)).corpo.passaportes).toEqual([
      { codigo: 'PASSAPORTE_AVANCADO', precoCentavos: 50_000, precoPixCentavos: 50_000 },
    ]);
  });

  it('CHECKOUT-16 nenhum avulso à venda, nem o Passaporte que o aluno tem: com o Avançado, a oferta vem vazia', async () => {
    const { cookie, usuarioId } = await alunoNoCacd('checkout16@kofi.test');

    const livre = (await postarELer(abrir, CAMINHO, CORPO, cookie)).corpo.passaportes.map((p: { codigo: string }) => p.codigo);
    expect(livre).toEqual(['PASSAPORTE_INICIANTE', 'PASSAPORTE_AVANCADO']);

    await darLicenca({ usuarioId, concursoId: cacd, produto: 'PASSAPORTE_AVANCADO' });
    expect((await postarELer(abrir, CAMINHO, CORPO, cookie)).corpo).toEqual({ passaportes: [], avisoUpgradeProporcional: false });
  });

  it('CHECKOUT-17 o concurso vem só da conta do aluno: um concursoId no corpo ou na URL não muda a oferta', async () => {
    const outro = (await obterPrisma().concursos.create({ data: { sigla: 'OUTRO17', nome: 'Outro', status: 'ativo' }, select: { id: true } })).id;
    await salvarPrecosDoAdmin({ concursoId: outro, precoIniciante: 1_000, precoAvancado: 2_000 }, { id: admin, ip: null });
    const { cookie } = await alunoNoCacd('checkout17@kofi.test');

    const comOutro = await postarELer(abrir, `${CAMINHO}?concursoId=${outro}`, { ...CORPO, concursoId: outro }, cookie);
    expect(comOutro.corpo.passaportes.map((p: { precoCentavos: number }) => p.precoCentavos)).toEqual([100_000, 126_000]);
  });

  it('CHECKOUT-18 cada abertura grava uma linha modal_destravamento_aberto com o aluno, o concurso e o ponto cabecalho_upgrade', async () => {
    const { cookie, usuarioId } = await alunoNoCacd('checkout18@kofi.test');

    await postarELer(abrir, CAMINHO, CORPO, cookie);
    await postarELer(abrir, CAMINHO, CORPO, cookie);

    const eventos = await obterPrisma().eventos_produto.findMany({
      where: { usuario_id: usuarioId },
      select: { nome_evento: true, concurso_id: true, ponto_bloqueio: true },
    });
    expect(eventos).toEqual([
      { nome_evento: 'modal_destravamento_aberto', concurso_id: cacd, ponto_bloqueio: 'cabecalho_upgrade' },
      { nome_evento: 'modal_destravamento_aberto', concurso_id: cacd, ponto_bloqueio: 'cabecalho_upgrade' },
    ]);
  });

  it('CHECKOUT-19 quando gravar o evento falha, a abertura devolve os planos do mesmo jeito', async () => {
    const { cookie, usuarioId } = await alunoNoCacd('checkout19@kofi.test');
    falhaDoEvento.ligada = true;

    const resposta = await postarELer(abrir, CAMINHO, CORPO, cookie);

    expect(resposta.status).toBe(200);
    expect(resposta.corpo.passaportes).toHaveLength(2);
    expect(await obterPrisma().eventos_produto.count({ where: { usuario_id: usuarioId } })).toBe(0);
  });

  it('CHECKOUT-25 escolher o concurso e abrir o modal não gravam pagamento, licença nem dados fiscais, e não chamam rede', async () => {
    const prisma = obterPrisma();
    // Os dados fiscais só passam pela consulta que cifra (N10); para contar as linhas basta o SQL.
    const fiscais = async () => (await prisma.$queryRaw<[{ n: bigint }]>`SELECT count(*) AS n FROM dados_fiscais_usuario`)[0].n;
    const contar = () => Promise.all([prisma.pagamentos.count(), prisma.assinaturas.count(), fiscais()]);
    const rede = vi.spyOn(globalThis, 'fetch');
    const antes = await contar();
    const { cookie } = await entrarComo('aluno', 'checkout25@kofi.test');

    expect((await postarELer(escolher, '/api/v1/concurso', { concursoId: cacd }, cookie)).status).toBe(200);
    expect((await postarELer(abrir, CAMINHO, CORPO, cookie)).status).toBe(200);
    expect((await postarELer(abrir, CAMINHO, CORPO, cookie)).status).toBe(200);

    expect(await contar()).toEqual(antes);
    expect(rede).not.toHaveBeenCalled();
    rede.mockRestore();
  });

  it('CHECKOUT-26 sem sessão responde 401 e com sessão de Admin responde 403, sem gravar evento', async () => {
    const outroAdmin = await entrarComo('admin', `checkout26-${randomUUID()}@kofi.test`);
    const antes = await obterPrisma().eventos_produto.count();

    expect((await postarELer(abrir, CAMINHO, CORPO, null)).status).toBe(401);
    expect((await postarELer(abrir, CAMINHO, CORPO, outroAdmin.cookie)).status).toBe(403);
    expect(await obterPrisma().eventos_produto.count()).toBe(antes);
  });
});
