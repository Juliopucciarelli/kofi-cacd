import { formatarDataHora } from '@kofi/core';
import { obterPrisma, semear } from '@kofi/db';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { desativarAdmin } from '../../../../servidor/admins/desativar-admin';
import { criarAdminTeste, criarConviteTeste, criarUsuarioTeste } from '../../../../teste/fabricas';
import { cabecalhosCom, renderizarLayout } from '../../../../teste/paginas';
import { entrarComo, usarAmbienteWebDeTeste } from '../../../../teste/sessao';
import { POST as desativarPost } from '../../../api/v1/admin/admins/[id]/desativar/route';
import { POST as reativarPost } from '../../../api/v1/admin/admins/[id]/reativar/route';
import PaginaAdmins from './page';

vi.mock('next/navigation', async (original) => (await import('../../../../teste/navegacao')).semRoteador(original));
const requisicaoAtual = vi.hoisted(() => ({ cabecalhos: new Headers() }));
vi.mock('next/headers', () => ({ headers: async () => requisicaoAtual.cabecalhos }));

const SENHA = 'senha-forte-de-quem-gere-admins';
const ULTIMO_ADMIN = { erro: { codigo: 'ultimo_admin_ativo', mensagem: 'Não é possível desativar o último administrador ativo.' } };

function alterar(acao: 'desativar' | 'reativar', alvoId: string, cookie: string) {
  const post = acao === 'desativar' ? desativarPost : reativarPost;
  return post(
    new Request(`http://localhost:3000/api/v1/admin/admins/${alvoId}/${acao}`, {
      method: 'POST',
      headers: { cookie, 'x-forwarded-for': '203.0.113.9' },
    }),
    { params: Promise.resolve({ id: alvoId }) },
  );
}

const usuario = (id: string) => obterPrisma().usuarios.findUniqueOrThrow({ where: { id } });
const sessoesDe = (usuarioId: string) => obterPrisma().sessoes.count({ where: { usuario_id: usuarioId } });
const auditoriaDe = (entidadeId: string) => obterPrisma().auditoria.findMany({ where: { entidade_id: entidadeId }, orderBy: { created_at: 'asc' } });
const desativarOutrosAdmins = (manter: string) =>
  obterPrisma().usuarios.updateMany({ where: { papel: 'admin', id: { not: manter } }, data: { ativo: false } });

beforeAll(async () => {
  await semear(obterPrisma());
});

beforeEach(() => {
  usarAmbienteWebDeTeste();
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('página "Administradores"', () => {
  it('ADMAUTH-30 lista ativos e depois desativados, por nome, com último acesso, e os convites pendentes ao final', async () => {
    const { cookie, usuarioId: euId } = await entrarComo('admin', 'lista-eu@kofi.test');
    const prisma = obterPrisma();
    await prisma.usuarios.update({ where: { id: euId }, data: { nome: 'Marina Eu' } });
    const { usuarioId: zeId } = await criarAdminTeste({ email: 'lista-ze@kofi.test', senha: SENHA });
    const { usuarioId: biaId } = await criarAdminTeste({ email: 'lista-bia@kofi.test', senha: SENHA });
    const { usuarioId: caioId } = await criarAdminTeste({ email: 'lista-caio@kofi.test', senha: SENHA });
    const acesso = new Date('2026-12-01T12:30:00Z');
    await prisma.usuarios.update({ where: { id: zeId }, data: { nome: 'Zé Ativo', ultimo_login_em: acesso } });
    await prisma.usuarios.update({ where: { id: biaId }, data: { nome: 'Bia Ativa' } });
    await prisma.usuarios.update({ where: { id: caioId }, data: { nome: 'Caio Desativado', ativo: false } });
    await criarUsuarioTeste({ email: 'lista-aluno@kofi.test', senha: SENHA });
    const expiraEm = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await criarConviteTeste({ email: 'lista-convite@kofi.test', expiraEm });
    await criarConviteTeste({ email: 'lista-vencido@kofi.test', expiraEm: new Date(Date.now() - 1000) });
    await criarConviteTeste({ email: 'lista-aceito@kofi.test', aceitoEm: new Date() });

    requisicaoAtual.cabecalhos = cabecalhosCom(cookie);
    const resultado = await renderizarLayout(() => PaginaAdmins());
    const html = 'html' in resultado ? resultado.html : '';

    const ordem = ['lista-bia', 'lista-eu', 'lista-ze', 'lista-caio', 'lista-convite'].map((nome) => html.indexOf(`${nome}@kofi.test`));
    expect(ordem.every((posicao) => posicao > 0)).toBe(true);
    expect([...ordem].sort((a, b) => a - b)).toEqual(ordem);
    for (const ausente of ['lista-aluno', 'lista-vencido', 'lista-aceito']) expect(html).not.toContain(`${ausente}@kofi.test`);
    expect(html).toContain('>Zé Ativo</td>');
    expect(html).toContain(`>${formatarDataHora(acesso)}</td>`);
    expect(html).toContain('>Nunca</td>');
    expect(html).toContain('>Desativado</span>');
    expect(html).toContain('>Convite pendente</span>');
    expect(html).toContain(`>Expira em ${formatarDataHora(expiraEm)}</td>`);
    expect(html).toContain('<h1 class="text-secao font-semibold text-texto">Administradores</h1>');
  });
});

describe('desativar e reativar administrador', () => {
  it('ADMAUTH-31 desativar grava ativo = false, apaga todas as sessões do alvo e devolve a situação', async () => {
    const { cookie } = await entrarComo('admin', 'des31-ator@kofi.test');
    const { usuarioId: alvoId } = await entrarComo('admin', 'des31-alvo@kofi.test');
    expect(await sessoesDe(alvoId)).toBe(1);

    const resposta = await alterar('desativar', alvoId, cookie);
    expect(resposta.status).toBe(200);
    expect(await resposta.json()).toEqual({ id: alvoId, ativo: false });
    expect((await usuario(alvoId)).ativo).toBe(false);
    expect(await sessoesDe(alvoId)).toBe(0);
  });

  it('ADMAUTH-32 reativar grava ativo = true e zera tentativas_falhas e bloqueado_ate', async () => {
    const { cookie } = await entrarComo('admin', 'rea32-ator@kofi.test');
    const { usuarioId: alvoId } = await criarAdminTeste({ email: 'rea32-alvo@kofi.test', senha: SENHA });
    await obterPrisma().usuarios.update({
      where: { id: alvoId },
      data: { ativo: false, tentativas_falhas: 3, bloqueado_ate: new Date(Date.now() + 60_000) },
    });

    const resposta = await alterar('reativar', alvoId, cookie);
    expect(resposta.status).toBe(200);
    expect(await resposta.json()).toEqual({ id: alvoId, ativo: true });
    const depois = await usuario(alvoId);
    expect([depois.ativo, depois.tentativas_falhas, depois.bloqueado_ate]).toEqual([true, 0, null]);
  });

  it('ADMAUTH-47 desativar e reativar gravam a auditoria com o ator, o alvo, antes, depois e o IP', async () => {
    const { cookie, usuarioId: atorId } = await entrarComo('admin', 'aud47-ator@kofi.test');
    const { usuarioId: alvoId } = await criarAdminTeste({ email: 'aud47-alvo@kofi.test', senha: SENHA });

    await alterar('desativar', alvoId, cookie);
    await alterar('reativar', alvoId, cookie);
    const linhas = await auditoriaDe(alvoId);
    expect(linhas.map((l) => [l.acao, l.ator_id, l.entidade, l.ip_address, l.antes_json, l.depois_json])).toEqual([
      ['admin.desativado', atorId, 'usuarios', '203.0.113.9', { email: 'aud47-alvo@kofi.test', ativo: true }, { email: 'aud47-alvo@kofi.test', ativo: false }],
      ['admin.reativado', atorId, 'usuarios', '203.0.113.9', { email: 'aud47-alvo@kofi.test', ativo: false }, { email: 'aud47-alvo@kofi.test', ativo: true }],
    ]);
  });

  it('ADMAUTH-51 quem desativa a própria conta perde a sessão: a requisição seguinte é recusada', async () => {
    await criarAdminTeste({ email: 'pro51-outro@kofi.test', senha: SENHA });
    const { cookie, usuarioId: euId } = await entrarComo('admin', 'pro51-eu@kofi.test');

    const resposta = await alterar('desativar', euId, cookie);
    expect(resposta.status).toBe(200);
    expect(await sessoesDe(euId)).toBe(0);
    expect((await alterar('reativar', euId, cookie)).status).toBe(401);
  });

  it('desativar ou reativar um id que não é de admin responde nao_encontrado', async () => {
    const { cookie } = await entrarComo('admin', 'nao-enc-ator@kofi.test');
    const { usuarioId: alunoId } = await criarUsuarioTeste({ email: 'nao-enc-aluno@kofi.test', senha: SENHA });

    for (const resposta of [await alterar('desativar', alunoId, cookie), await alterar('reativar', 'nao-e-uuid', cookie)]) {
      expect(resposta.status).toBe(404);
      expect((await resposta.json()).erro.codigo).toBe('nao_encontrado');
    }
    expect((await usuario(alunoId)).ativo).toBe(true);
  });

  it('ADMAUTH-33 desativar o último admin ativo é recusado sem alterar nada', async () => {
    const { cookie, usuarioId: euId } = await entrarComo('admin', 'ult33-eu@kofi.test');
    await desativarOutrosAdmins(euId);

    const resposta = await alterar('desativar', euId, cookie);
    expect(resposta.status).toBe(409);
    expect(await resposta.json()).toEqual(ULTIMO_ADMIN);
    expect((await usuario(euId)).ativo).toBe(true);
    expect(await sessoesDe(euId)).toBe(1);
    expect(await auditoriaDe(euId)).toEqual([]);
  });

  it('ADMAUTH-34 duas desativações simultâneas que deixariam nenhum ativo: uma vale, a outra é recusada', async () => {
    const { usuarioId: aId } = await criarAdminTeste({ email: 'con34-a@kofi.test', senha: SENHA });
    const { usuarioId: bId } = await criarAdminTeste({ email: 'con34-b@kofi.test', senha: SENHA });
    await desativarOutrosAdmins(aId);
    await obterPrisma().usuarios.update({ where: { id: bId }, data: { ativo: true } });

    const resultados = await Promise.allSettled([
      desativarAdmin({ atorId: aId, alvoId: bId, ip: null }),
      desativarAdmin({ atorId: bId, alvoId: aId, ip: null }),
    ]);
    const recusas = resultados.filter((r) => r.status === 'rejected').map((r) => (r as PromiseRejectedResult).reason);
    expect(resultados.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect(recusas.map((erro) => [erro.codigo, erro.message])).toEqual([['ultimo_admin_ativo', ULTIMO_ADMIN.erro.mensagem]]);
    const ativos = await obterPrisma().usuarios.count({ where: { papel: 'admin', ativo: true } });
    expect(ativos).toBe(1);
  });
});
