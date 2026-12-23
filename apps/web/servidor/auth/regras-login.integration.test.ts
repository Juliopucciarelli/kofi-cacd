import { obterPrisma, registrarFalhaLogin, registrarLoginOk, semear } from '@kofi/db';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { cookiesDe, pedido } from '../../teste/auth';
import { criarAdminTeste } from '../../teste/fabricas';
import { cabecalhosCom, pedirPagina } from '../../teste/paginas';
import { usarAmbienteWebDeTeste } from '../../teste/sessao';
import { rotaAdmin } from '../rotas/rota';
import { responderAuth } from './responder-auth';

const SENHA = 'senha-forte-do-admin-123';
const ERRADA = 'senha-errada-qualquer-0';
const BLOQUEADO = { erro: { codigo: 'acesso_bloqueado', mensagem: 'Acesso bloqueado após 5 tentativas erradas. Tente de novo em 15 minutos.' } };
const CREDENCIAIS_INVALIDAS = { erro: { codigo: 'credenciais_invalidas', mensagem: 'E-mail ou senha incorretos.' } };
const MINUTO = 60_000;
const HORA = 60 * MINUTO;

const entrar = (email: string, senha: string) => responderAuth(pedido('/sign-in/email', { corpo: { email, password: senha } }));
const usuario = (id: string) => obterPrisma().usuarios.findUniqueOrThrow({ where: { id } });
const sessoesDe = (usuarioId: string) => obterPrisma().sessoes.count({ where: { usuario_id: usuarioId } });

const rotaDeAdmin = rotaAdmin({ saida: z.object({ ok: z.boolean() }), executar: async () => ({ ok: true }) });
const chamarRotaAdmin = (cookie: string) =>
  rotaDeAdmin(new Request('http://localhost:3000/api/v1/teste', { headers: { cookie } }), { params: Promise.resolve({}) });

/** Põe a última requisição das sessões do usuário no instante dado. O trigger que grava NOW() fica desligado só nesta transação. */
async function pararSessoes(usuarioId: string, ultimaRequisicao: Date) {
  const prisma = obterPrisma();
  await prisma.$transaction([
    prisma.$executeRaw`ALTER TABLE sessoes DISABLE TRIGGER set_updated_at_sessoes`,
    prisma.sessoes.updateMany({ where: { usuario_id: usuarioId }, data: { updated_at: ultimaRequisicao } }),
    prisma.$executeRaw`ALTER TABLE sessoes ENABLE TRIGGER set_updated_at_sessoes`,
  ]);
}

/** Admin logado com a última requisição da sessão no instante dado. */
async function adminParadoDesde(email: string, ultimaRequisicao: Date) {
  const { usuarioId } = await criarAdminTeste({ email, senha: SENHA });
  const cookie = cookiesDe(await entrar(email, SENHA));
  await pararSessoes(usuarioId, ultimaRequisicao);
  return { usuarioId, cookie };
}

beforeAll(async () => {
  await semear(obterPrisma());
});

beforeEach(() => {
  usarAmbienteWebDeTeste();
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('bloqueio do login do admin', () => {
  it('ADMAUTH-04 a 5ª senha errada seguida grava bloqueado_ate = agora + 15 min e responde a mensagem do bloqueio', async () => {
    const { usuarioId } = await criarAdminTeste({ email: 'admauth04@kofi.test', senha: SENHA });
    for (let vez = 1; vez <= 4; vez += 1) {
      const resposta = await entrar('admauth04@kofi.test', ERRADA);
      expect(resposta.status, `tentativa ${vez}`).toBe(401);
      expect(await resposta.json()).toEqual(CREDENCIAIS_INVALIDAS);
    }
    expect((await usuario(usuarioId)).tentativas_falhas).toBe(4);

    const antes = Date.now();
    const quinta = await entrar('admauth04@kofi.test', ERRADA);
    expect(quinta.status).toBe(423);
    expect(await quinta.json()).toEqual(BLOQUEADO);
    const bloqueadoAte = (await usuario(usuarioId)).bloqueado_ate?.getTime() ?? 0;
    expect(bloqueadoAte).toBeGreaterThanOrEqual(antes + 15 * MINUTO - 1000);
    expect(bloqueadoAte).toBeLessThanOrEqual(Date.now() + 15 * MINUTO);
    expect(await sessoesDe(usuarioId)).toBe(0);
  });

  it('ADMAUTH-05 bloqueado, até a senha certa é recusada com a mensagem do bloqueio, sem sessão e sem somar tentativa', async () => {
    const { usuarioId } = await criarAdminTeste({ email: 'admauth05@kofi.test', senha: SENHA });
    const ate = new Date(Date.now() + 10 * MINUTO);
    await obterPrisma().usuarios.update({ where: { id: usuarioId }, data: { bloqueado_ate: ate, tentativas_falhas: 0 } });

    for (const senha of [SENHA, ERRADA]) {
      const resposta = await entrar('admauth05@kofi.test', senha);
      expect(resposta.status).toBe(423);
      expect(await resposta.json()).toEqual(BLOQUEADO);
    }
    const depois = await usuario(usuarioId);
    expect([depois.tentativas_falhas, depois.bloqueado_ate?.getTime()]).toEqual([0, ate.getTime()]);
    expect(await sessoesDe(usuarioId)).toBe(0);
  });

  it('ADMAUTH-05 login aceito pelo Better Auth não confirma se o admin foi bloqueado no meio do caminho', async () => {
    const { usuarioId } = await criarAdminTeste({ email: 'admauth05b@kofi.test', senha: SENHA });
    const agora = new Date();
    await obterPrisma().usuarios.update({ where: { id: usuarioId }, data: { bloqueado_ate: new Date(agora.getTime() + MINUTO) } });
    expect(await registrarLoginOk(usuarioId, agora)).toBe(false);
    expect((await usuario(usuarioId)).ultimo_login_em).toBeNull();
  });

  it('ADMAUTH-05 rajada de senhas erradas: só as 4 primeiras dizem "incorretos"; depois do bloqueio, todas respondem bloqueio sem somar', async () => {
    const { usuarioId } = await criarAdminTeste({ email: 'admauth05c@kofi.test', senha: SENHA });
    const respostas = await Promise.all(Array.from({ length: 12 }, () => entrar('admauth05c@kofi.test', ERRADA)));
    const status = respostas.map((resposta) => resposta.status);
    expect([status.filter((s) => s === 401).length, status.filter((s) => s === 423).length]).toEqual([4, 8]);
    const depois = await usuario(usuarioId);
    expect(depois.tentativas_falhas).toBe(0);
    expect(depois.bloqueado_ate?.getTime() ?? 0).toBeGreaterThan(Date.now());
  });

  it('ADMAUTH-05 falha que chega com o bloqueio já valendo não soma nem estende o bloqueio', async () => {
    // Contador em 2 com bloqueio valendo: um estado que só um pedido em paralelo deixa.
    const bloqueio = new Date(Date.now() + 5 * MINUTO);
    const id = (await criarAdminTeste({ email: 'admauth05d@kofi.test', senha: SENHA })).usuarioId;
    await obterPrisma().usuarios.updateMany({ where: { id }, data: { tentativas_falhas: 2, bloqueado_ate: bloqueio } });

    expect(await registrarFalhaLogin(id, new Date())).toEqual({ bloqueado: true });
    const { tentativas_falhas, bloqueado_ate } = await usuario(id);
    expect({ tentativas_falhas, bloqueado_ate }).toEqual({ tentativas_falhas: 2, bloqueado_ate: bloqueio });
  });

  it('ADMAUTH-07 depois que o bloqueio vence, a senha errada é a 1ª de uma nova série', async () => {
    const { usuarioId } = await criarAdminTeste({ email: 'admauth07@kofi.test', senha: SENHA });
    await obterPrisma().usuarios.update({
      where: { id: usuarioId },
      data: { bloqueado_ate: new Date(Date.now() - MINUTO), tentativas_falhas: 0 },
    });

    const resposta = await entrar('admauth07@kofi.test', ERRADA);
    expect(resposta.status).toBe(401);
    const depois = await usuario(usuarioId);
    expect([depois.tentativas_falhas, depois.bloqueado_ate]).toEqual([1, null]);
  });

  describe('ADMAUTH-08 admin desativado', () => {
    it('ADMAUTH-08 com a senha certa ouve que a conta está desativada, sem sessão', async () => {
      const { usuarioId } = await criarAdminTeste({ email: 'admauth08@kofi.test', senha: SENHA });
      await obterPrisma().usuarios.update({ where: { id: usuarioId }, data: { ativo: false } });

      const resposta = await entrar('admauth08@kofi.test', SENHA);
      expect(resposta.status).toBe(403);
      expect(await resposta.json()).toEqual({
        erro: { codigo: 'conta_desativada', mensagem: 'Sua conta de administrador está desativada. Fale com outro administrador.' },
      });
      expect(await sessoesDe(usuarioId)).toBe(0);
    });

    it('ADMAUTH-08 com a senha errada recebe "E-mail ou senha incorretos."', async () => {
      const { usuarioId } = await criarAdminTeste({ email: 'admauth08e@kofi.test', senha: SENHA });
      await obterPrisma().usuarios.update({ where: { id: usuarioId }, data: { ativo: false } });

      const resposta = await entrar('admauth08e@kofi.test', ERRADA);
      expect(resposta.status).toBe(401);
      expect(await resposta.json()).toEqual(CREDENCIAIS_INVALIDAS);
    });
  });
});

describe('8 horas sem requisição', () => {
  it('ADMAUTH-09 com a última requisição há 7 h 59 min, a sessão vale e a atividade é gravada', async () => {
    const { cookie, usuarioId } = await adminParadoDesde('admauth09@kofi.test', new Date(Date.now() - 8 * HORA + MINUTO));
    const antes = Date.now();

    expect((await chamarRotaAdmin(cookie)).status).toBe(200);
    const pagina = await pedirPagina('/admin', cabecalhosCom(cookie));
    expect([pagina.status, pagina.headers.get('location')]).toEqual([200, null]);

    const sessao = await obterPrisma().sessoes.findFirstOrThrow({ where: { usuario_id: usuarioId } });
    expect(sessao.updated_at.getTime()).toBeGreaterThanOrEqual(antes - 1000);
  });

  it('ADMAUTH-09 requisições a menos de 8 h uma da outra mantêm a sessão por mais de 8 h no total', async () => {
    const { cookie, usuarioId } = await adminParadoDesde('admauth09b@kofi.test', new Date(Date.now() - 5 * HORA));
    expect((await chamarRotaAdmin(cookie)).status).toBe(200);
    // A requisição de agora conta: daqui a 5 h a sessão terá 10 h de vida e só 5 h parada.
    await pararSessoes(usuarioId, new Date(Date.now() - 5 * HORA));
    expect((await chamarRotaAdmin(cookie)).status).toBe(200);
  });

  it('ADMAUTH-10 parada há 8 h, a sessão do admin some: 401 na API e /admin/entrar nas páginas', async () => {
    const { cookie, usuarioId } = await adminParadoDesde('admauth10@kofi.test', new Date(Date.now() - 8 * HORA - 1000));

    const api = await chamarRotaAdmin(cookie);
    expect(api.status).toBe(401);
    expect(await api.json()).toEqual({ erro: { codigo: 'nao_autenticado', mensagem: 'Entre na sua conta para continuar.' } });
    expect(await sessoesDe(usuarioId)).toBe(0);

    const pagina = await pedirPagina('/admin', cabecalhosCom(cookie));
    expect([pagina.status, pagina.headers.get('location')]).toEqual([307, 'http://localhost:3000/admin/entrar']);
  });

  it('ADMAUTH-10 parada há 8 h, as rotas do próprio Better Auth também recusam a sessão', async () => {
    const { cookie, usuarioId } = await adminParadoDesde('admauth10b@kofi.test', new Date(Date.now() - 9 * HORA));

    const resposta = await responderAuth(pedido('/list-sessions', { cookie }));
    expect(resposta.status).toBe(401);
    expect(await resposta.json()).toEqual({ erro: { codigo: 'nao_autenticado', mensagem: 'Entre na sua conta para continuar.' } });
    expect(await sessoesDe(usuarioId)).toBe(0);
  });
});
