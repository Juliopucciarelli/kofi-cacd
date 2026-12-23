import { obterPrisma, semear } from '@kofi/db';
import { type ClienteEmail, definirClienteEmail, type MensagemEmail } from '@kofi/integracoes';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { responderAuth } from '../../../../servidor/auth/responder-auth';
import { logger } from '../../../../servidor/log';
import { rotaAdmin } from '../../../../servidor/rotas/rota';
import { cookiesDe, pedido } from '../../../../teste/auth';
import { criarAdminTeste, criarUsuarioTeste } from '../../../../teste/fabricas';
import { renderizarLayout } from '../../../../teste/paginas';
import { entrarComo, usarAmbienteWebDeTeste } from '../../../../teste/sessao';
import PaginaRedefinirSenha from './page';

vi.mock('next/navigation', async (original) => (await import('../../../../teste/navegacao')).semRoteador(original));

const SENHA = 'senha-forte-do-admin-123';
const NOVA = 'senha-nova-do-admin-456';
const LINK_INVALIDO = { erro: { codigo: 'link_invalido', mensagem: 'Este link não vale mais. Peça um novo na tela de login.' } };
const HORA = 60 * 60 * 1000;

// Nenhum e-mail sai de verdade (Q11).
let enviados: MensagemEmail[];
const clienteFalso: ClienteEmail = { enviar: async (mensagem) => void enviados.push(mensagem) };

const pedirRedefinicao = (email: string, ip?: string) =>
  responderAuth(pedido('/request-password-reset', { corpo: { email, redirectTo: '/admin/redefinir-senha' }, ...(ip ? { ip } : {}) }));
const trocarSenha = (token: string, novaSenha: string) => responderAuth(pedido('/reset-password', { corpo: { newPassword: novaSenha, token } }));
const abrirLink = (token: string) => responderAuth(pedido(`/reset-password/${token}?callbackURL=${encodeURIComponent('/admin/redefinir-senha')}`));
const entrar = (email: string, senha: string) => responderAuth(pedido('/sign-in/email', { corpo: { email, password: senha } }));

function tokenDoLink(mensagem: MensagemEmail | undefined): string {
  return /\/api\/auth\/reset-password\/([^?\s"]+)\?callbackURL=/.exec(mensagem?.texto ?? '')?.[1] ?? '';
}

/** Pede a redefinição e devolve o token do link que chegou no e-mail. */
async function tokenPara(email: string): Promise<string> {
  enviados = [];
  expect((await pedirRedefinicao(email)).status).toBe(200);
  expect(enviados).toHaveLength(1);
  return tokenDoLink(enviados[0]);
}

async function renderizar(busca: Record<string, string>): Promise<string> {
  const resultado = await renderizarLayout(() => PaginaRedefinirSenha({ searchParams: Promise.resolve(busca) }));
  return 'html' in resultado ? resultado.html : '';
}

const rotaDeAdmin = rotaAdmin({ saida: z.object({ ok: z.boolean() }), executar: async () => ({ ok: true }) });
const chamarRotaAdmin = (cookie: string) =>
  rotaDeAdmin(new Request('http://localhost:3000/api/v1/teste', { headers: { cookie } }), { params: Promise.resolve({}) });

beforeAll(async () => {
  await semear(obterPrisma());
});

beforeEach(() => {
  usarAmbienteWebDeTeste();
  enviados = [];
  definirClienteEmail(clienteFalso);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  definirClienteEmail(undefined);
});

describe('pedir a redefinição', () => {
  it('ADMAUTH-24 admin, aluno e e-mail sem conta recebem a mesma resposta', async () => {
    await criarAdminTeste({ email: 'admin24@kofi.test', senha: SENHA });
    await criarUsuarioTeste({ email: 'aluno24@kofi.test', senha: SENHA, papel: 'aluno' });
    const respostas = await Promise.all(['admin24@kofi.test', 'aluno24@kofi.test', 'ninguem24@kofi.test'].map((email) => pedirRedefinicao(email)));
    const corpos = await Promise.all(respostas.map(async (resposta) => ({ status: resposta.status, corpo: await resposta.json() })));
    expect(corpos[1]).toEqual(corpos[0]);
    expect(corpos[2]).toEqual(corpos[0]);
    expect(corpos[0]?.status).toBe(200);
  });

  it('ADMAUTH-24 a tela mostra a mesma mensagem para qualquer e-mail, no formulário de pedido', async () => {
    const html = await renderizar({});
    expect(html).toContain('<form');
    expect(html).toContain('>E-mail</label>');
  });

  it('ADMAUTH-25 admin ativo recebe o link que vale 1 h, e o banco guarda só o hash do token', async () => {
    const { usuarioId } = await criarAdminTeste({ email: 'admin25@kofi.test', senha: SENHA });
    const antes = Date.now();
    const token = await tokenPara('Admin25@Kofi.test');

    const [mensagem] = enviados;
    expect(mensagem?.para).toBe('admin25@kofi.test');
    expect(mensagem?.assunto).toBe('Redefinir sua senha do Admin do Kofi CACD');
    expect(mensagem?.html).toContain(`http://localhost:3000/api/auth/reset-password/${token}?callbackURL=`);
    const verificacoes = await obterPrisma().verificacoes.findMany({ where: { valor: usuarioId } });
    expect(verificacoes).toHaveLength(1);
    const validade = (verificacoes[0]?.expires_at.getTime() ?? 0) - antes;
    expect(validade).toBeGreaterThanOrEqual(HORA - 1000);
    expect(validade).toBeLessThanOrEqual(HORA + 5000);
    expect(JSON.stringify(verificacoes)).not.toContain(token);

    const aberto = await abrirLink(token);
    expect(aberto.status).toBe(302);
    expect(aberto.headers.get('location')).toBe(`http://localhost:3000/admin/redefinir-senha?token=${token}`);
  });

  it.each([
    ['e-mail sem conta', 'ninguem26@kofi.test', null],
    ['aluno', 'aluno26@kofi.test', 'aluno'],
    ['admin desativado', 'desativado26@kofi.test', 'desativado'],
  ] as const)('ADMAUTH-26 %s não recebe e-mail', async (_caso, email, tipo) => {
    if (tipo === 'aluno') await criarUsuarioTeste({ email, senha: SENHA, papel: 'aluno' });
    if (tipo === 'desativado') {
      const { usuarioId } = await criarAdminTeste({ email, senha: SENHA });
      await obterPrisma().usuarios.update({ where: { id: usuarioId }, data: { ativo: false } });
    }
    expect((await pedirRedefinicao(email)).status).toBe(200);
    expect(enviados).toEqual([]);
  });

  it('ADMAUTH-29 a 11ª solicitação do mesmo IP em 1 minuto recebe 429 com a mensagem de BASE-30', async () => {
    const status: number[] = [];
    for (let vez = 0; vez < 10; vez += 1) status.push((await pedirRedefinicao('ninguem29@kofi.test', '203.0.113.29')).status);
    expect(status).toEqual(Array.from({ length: 10 }, () => 200));
    const decimaPrimeira = await pedirRedefinicao('ninguem29@kofi.test', '203.0.113.29');
    expect(decimaPrimeira.status).toBe(429);
    expect(await decimaPrimeira.json()).toEqual({ erro: { codigo: 'limite_excedido', mensagem: 'Muitas tentativas. Aguarde um instante e tente novamente.' } });
  });

  it('ADMAUTH-54 sem envio de e-mail configurado, responde igual, não envia e registra o aviso sem o e-mail nem o link', async () => {
    await criarAdminTeste({ email: 'admin54@kofi.test', senha: SENHA });
    const igual = await (await pedirRedefinicao('ninguem54@kofi.test')).json();
    definirClienteEmail(null);
    const aviso = vi.spyOn(logger, 'warn');

    const resposta = await pedirRedefinicao('admin54@kofi.test');

    expect(resposta.status).toBe(200);
    expect(await resposta.json()).toEqual(igual);
    expect(enviados).toEqual([]);
    expect(aviso).toHaveBeenCalledWith('envio de e-mail não configurado');
    const registrado = JSON.stringify(aviso.mock.calls);
    expect(registrado).not.toContain('admin54@kofi.test');
    expect(registrado).not.toContain('reset-password');
  });
});

describe('trocar a senha pelo link', () => {
  it('ADMAUTH-27 troca a senha, apaga as sessões, zera falhas e bloqueio, e o link não vale de novo', async () => {
    const { cookie, usuarioId } = await entrarComo('admin', 'admin27@kofi.test');
    await obterPrisma().usuarios.update({
      where: { id: usuarioId },
      data: { tentativas_falhas: 3, bloqueado_ate: new Date(Date.now() + 10 * 60 * 1000) },
    });
    const token = await tokenPara('admin27@kofi.test');

    const resposta = await trocarSenha(token, NOVA);
    expect(resposta.status).toBe(200);

    expect(await obterPrisma().sessoes.count({ where: { usuario_id: usuarioId } })).toBe(0);
    expect((await chamarRotaAdmin(cookie)).status).toBe(401);
    const usuario = await obterPrisma().usuarios.findUniqueOrThrow({ where: { id: usuarioId } });
    expect([usuario.tentativas_falhas, usuario.bloqueado_ate]).toEqual([0, null]);
    expect((await entrar('admin27@kofi.test', NOVA)).status).toBe(200);
    expect((await entrar('admin27@kofi.test', 'senha-forte-de-teste-123')).status).toBe(401);

    const deNovo = await trocarSenha(token, 'outra-senha-nova-789');
    expect(deNovo.status).toBe(410);
    expect(await deNovo.json()).toEqual(LINK_INVALIDO);
  });

  it('ADMAUTH-27 senha nova fora de 12 a 128 caracteres marca o campo e o link continua valendo', async () => {
    await criarAdminTeste({ email: 'admin27-curta@kofi.test', senha: SENHA });
    const token = await tokenPara('admin27-curta@kofi.test');
    for (const senha of ['onze-caract', 'x'.repeat(129)]) {
      const resposta = await trocarSenha(token, senha);
      expect(resposta.status).toBe(400);
      expect(await resposta.json()).toMatchObject({ erro: { codigo: 'entrada_invalida', campos: [{ campo: 'senha' }] } });
    }
    expect((await trocarSenha(token, NOVA)).status).toBe(200);
  });

  it('ADMAUTH-47 a senha redefinida grava a auditoria com o admin, o IP e sem a senha nem o token', async () => {
    const { usuarioId } = await criarAdminTeste({ email: 'admin47-redef@kofi.test', senha: SENHA });
    const token = await tokenPara('admin47-redef@kofi.test');
    await responderAuth(pedido('/reset-password', { corpo: { newPassword: NOVA, token }, ip: '203.0.113.48' }));
    const linhas = await obterPrisma().auditoria.findMany({ where: { acao: 'admin.senha_redefinida', entidade_id: usuarioId } });
    expect(linhas).toHaveLength(1);
    expect(linhas[0]).toMatchObject({
      ator_id: usuarioId,
      entidade: 'usuarios',
      antes_json: null,
      depois_json: { email: 'admin47-redef@kofi.test' },
      ip_address: '203.0.113.48',
    });
    const texto = JSON.stringify(linhas);
    expect(texto).not.toContain(NOVA);
    expect(texto).not.toContain(token);
  });

  describe('ADMAUTH-28 link expirado, usado ou que não existe', () => {
    it('ADMAUTH-28 a tela com error=INVALID_TOKEN mostra o aviso, sem formulário', async () => {
      const html = await renderizar({ error: 'INVALID_TOKEN' });
      expect(html).toContain('Este link não vale mais. Peça um novo na tela de login.');
      expect(html).not.toContain('<form');
    });

    it('ADMAUTH-28 expirado: o link leva ao aviso e a troca é recusada', async () => {
      const { usuarioId } = await criarAdminTeste({ email: 'admin28-expirado@kofi.test', senha: SENHA });
      const token = await tokenPara('admin28-expirado@kofi.test');
      await obterPrisma().verificacoes.updateMany({ where: { valor: usuarioId }, data: { expires_at: new Date(Date.now() - 1000) } });

      expect((await abrirLink(token)).headers.get('location')).toBe('http://localhost:3000/admin/redefinir-senha?error=INVALID_TOKEN');
      const resposta = await trocarSenha(token, NOVA);
      expect(resposta.status).toBe(410);
      expect(await resposta.json()).toEqual(LINK_INVALIDO);
    });

    it('ADMAUTH-28 já usado: o link leva ao aviso', async () => {
      await criarAdminTeste({ email: 'admin28-usado@kofi.test', senha: SENHA });
      const token = await tokenPara('admin28-usado@kofi.test');
      expect((await trocarSenha(token, NOVA)).status).toBe(200);
      expect((await abrirLink(token)).headers.get('location')).toBe('http://localhost:3000/admin/redefinir-senha?error=INVALID_TOKEN');
    });

    it('ADMAUTH-28 que não existe: o link leva ao aviso e a troca é recusada', async () => {
      expect((await abrirLink('token-que-nunca-existiu')).headers.get('location')).toBe('http://localhost:3000/admin/redefinir-senha?error=INVALID_TOKEN');
      const resposta = await trocarSenha('token-que-nunca-existiu', NOVA);
      expect(resposta.status).toBe(410);
      expect(await resposta.json()).toEqual(LINK_INVALIDO);
    });
  });

  it('ADMAUTH-27 com o token na URL, a tela mostra o formulário da senha nova', async () => {
    const html = await renderizar({ token: 'um-token' });
    expect(html).toContain('>Senha nova</label>');
    expect(html).toContain('>Confirme a senha nova</label>');
  });
});

// A sessão nasce do login com a senha nova; o cookie dela abre /admin.
it('ADMAUTH-27 o login com a senha nova dá uma sessão que abre a área do Admin', async () => {
  await criarAdminTeste({ email: 'admin27-sessao@kofi.test', senha: SENHA });
  const token = await tokenPara('admin27-sessao@kofi.test');
  await trocarSenha(token, NOVA);
  const cookie = cookiesDe(await entrar('admin27-sessao@kofi.test', NOVA));
  expect((await chamarRotaAdmin(cookie)).status).toBe(200);
});
