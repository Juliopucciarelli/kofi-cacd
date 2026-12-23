import { createHash } from 'node:crypto';
import { obterPrisma, semear } from '@kofi/db';
import { type ClienteEmail, definirClienteEmail, type MensagemEmail } from '@kofi/integracoes';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { criarUsuarioTeste } from '../../../../../teste/fabricas';
import { entrarComo, usarAmbienteWebDeTeste } from '../../../../../teste/sessao';
import { POST } from './route';

const HORAS_48 = 48 * 60 * 60 * 1000;

// Nenhum e-mail sai de verdade (Q11): o cliente falso guarda as mensagens.
let enviados: MensagemEmail[];
let falharEnvio: boolean;
const clienteFalso: ClienteEmail = {
  async enviar(mensagem) {
    if (falharEnvio) throw new Error('falha simulada');
    enviados.push(mensagem);
  },
};

let cookieAdmin: string;
let adminId: string;

function convidar(email: unknown, cookie = cookieAdmin) {
  return POST(
    new Request('http://localhost:3000/api/v1/admin/convites', {
      method: 'POST',
      headers: { cookie, 'content-type': 'application/json', 'x-forwarded-for': '203.0.113.7, 10.0.0.1' },
      body: JSON.stringify({ email }),
    }),
    { params: Promise.resolve({}) },
  );
}

const sha256 = (token: string) => createHash('sha256').update(token).digest('hex');

const convitesDe =(email: string) => obterPrisma().convites_admin.findMany({ where: { email }, orderBy: [{ created_at: 'asc' }, { id: 'asc' }] });

function tokenDoLink(mensagem: MensagemEmail | undefined): string {
  const achado = /http:\/\/localhost:3000\/admin\/convite\/([A-Za-z0-9_-]+)/.exec(mensagem?.texto ?? '');
  return achado?.[1] ?? '';
}

beforeAll(async () => {
  await semear(obterPrisma());
  usarAmbienteWebDeTeste();
  ({ cookie: cookieAdmin, usuarioId: adminId } = await entrarComo('admin', 'admin-convites@kofi.test'));
  vi.unstubAllEnvs();
});

beforeEach(() => {
  usarAmbienteWebDeTeste();
  vi.stubEnv('RESEND_API_KEY', 're_teste');
  vi.stubEnv('EMAIL_REMETENTE', 'Kofi CACD <nao-responda@kofi.test>');
  enviados = [];
  falharEnvio = false;
  definirClienteEmail(clienteFalso);
});

afterEach(() => {
  vi.unstubAllEnvs();
  definirClienteEmail(undefined);
});

describe('POST /api/v1/admin/convites', () => {
  it('ADMAUTH-17 grava o hash do token com validade de 48 h, envia o link e devolve o e-mail', async () => {
    const antes = Date.now();
    const resposta = await convidar('Convidado17@Kofi.test ');
    expect(resposta.status).toBe(200);
    expect(await resposta.json()).toEqual({ email: 'convidado17@kofi.test' });

    const [convite, ...outros] = await convitesDe('convidado17@kofi.test');
    expect(outros).toEqual([]);
    expect(enviados).toHaveLength(1);
    const [mensagem] = enviados;
    expect(mensagem?.para).toBe('convidado17@kofi.test');
    expect(mensagem?.assunto).toBe('Convite para o Admin do Kofi CACD');
    expect(mensagem?.chaveIdempotencia).toBe(`convite-${convite?.id}`);
    const token = tokenDoLink(mensagem);
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(mensagem?.html).toContain(`http://localhost:3000/admin/convite/${token}`);
    expect(convite?.token_hash).toBe(sha256(token));
    expect(JSON.stringify(convite)).not.toContain(token);
    const validade = (convite?.expira_em.getTime() ?? 0) - antes;
    expect(validade).toBeGreaterThanOrEqual(HORAS_48 - 1000);
    expect(validade).toBeLessThanOrEqual(HORAS_48 + 5000);
    expect([convite?.aceito_em, convite?.criado_por]).toEqual([null, adminId]);
  });

  it('ADMAUTH-21 um novo convite para o mesmo e-mail invalida o pendente e vale sozinho', async () => {
    expect((await convidar('dupla21@kofi.test')).status).toBe(200);
    expect((await convidar('dupla21@kofi.test')).status).toBe(200);
    const [antigo, novo] = await convitesDe('dupla21@kofi.test');
    const agora = Date.now();
    expect(antigo?.expira_em.getTime()).toBeLessThanOrEqual(agora);
    expect(novo?.expira_em.getTime()).toBeGreaterThan(agora + HORAS_48 - 60_000);
    expect(novo?.token_hash).toBe(sha256(tokenDoLink(enviados[1])));
  });

  it.each([
    ['aluno', 'aluna22@kofi.test'],
    ['admin', 'admin22@kofi.test'],
  ] as const)('ADMAUTH-22 e-mail que já é de um %s é recusado sem convite nem e-mail', async (papel, email) => {
    await criarUsuarioTeste({ email, senha: 'senha-forte-de-teste-22', papel });
    const resposta = await convidar(email.toUpperCase());
    expect(resposta.status).toBe(409);
    expect(await resposta.json()).toEqual({ erro: { codigo: 'email_ja_cadastrado', mensagem: 'Este e-mail já tem uma conta no Kofi.' } });
    expect(await convitesDe(email)).toEqual([]);
    expect(enviados).toEqual([]);
  });

  it.each([
    ['RESEND_API_KEY', 'sem-chave42@kofi.test'],
    ['EMAIL_REMETENTE', 'sem-remetente42@kofi.test'],
  ])('ADMAUTH-42 sem %s recusa com "O envio de e-mails não está configurado." sem criar convite', async (variavel, email) => {
    definirClienteEmail(undefined);
    vi.stubEnv(variavel, '');
    const resposta = await convidar(email);
    expect(resposta.status).toBe(503);
    expect(await resposta.json()).toEqual({ erro: { codigo: 'email_nao_configurado', mensagem: 'O envio de e-mails não está configurado.' } });
    expect(await convitesDe(email)).toEqual([]);
  });

  it('ADMAUTH-49 se o envio falha, apaga o convite novo, mantém o pendente anterior e mostra a mensagem', async () => {
    expect((await convidar('falha49@kofi.test')).status).toBe(200);
    const [anterior] = await convitesDe('falha49@kofi.test');

    falharEnvio = true;
    const resposta = await convidar('falha49@kofi.test');
    expect(resposta.status).toBe(502);
    expect(await resposta.json()).toEqual({
      erro: { codigo: 'falha_envio_email', mensagem: 'Não foi possível enviar o convite. Tente de novo em instantes.' },
    });
    const convites = await convitesDe('falha49@kofi.test');
    expect(convites.map(({ id }) => id)).toEqual([anterior?.id]);
    expect(convites[0]?.expira_em).toEqual(anterior?.expira_em);
  });

  it.each([
    ['sem formato de e-mail', 'nao-e-email'],
    ['com 255 caracteres', `${'a'.repeat(243)}@kofi.test.br`],
    ['vazio', ''],
  ])('ADMAUTH-50 e-mail %s é recusado com o campo marcado, sem convite', async (_caso, email) => {
    const resposta = await convidar(email);
    expect(resposta.status).toBe(400);
    const corpo = (await resposta.json()) as { erro: { codigo: string; campos: Array<{ campo: string }> } };
    expect(corpo.erro.codigo).toBe('entrada_invalida');
    expect(corpo.erro.campos.map(({ campo }) => campo)).toEqual(['email']);
    expect(await obterPrisma().convites_admin.count({ where: { email: email.toLowerCase() } })).toBe(0);
    expect(enviados).toEqual([]);
  });

  it('ADMAUTH-47 o convite enviado grava a auditoria com o ator, o IP e sem o token', async () => {
    await convidar('auditado47@kofi.test');
    const [convite] = await convitesDe('auditado47@kofi.test');
    const linhas = await obterPrisma().auditoria.findMany({ where: { entidade_id: convite?.id } });
    expect(linhas).toHaveLength(1);
    expect(linhas[0]).toMatchObject({
      ator_id: adminId,
      acao: 'admin.convite_criado',
      entidade: 'convites_admin',
      antes_json: null,
      depois_json: { email: 'auditado47@kofi.test', expira_em: convite?.expira_em.toISOString() },
      ip_address: '203.0.113.7',
    });
    const texto = JSON.stringify(linhas);
    expect(texto).not.toContain(tokenDoLink(enviados[0]));
    expect(texto).not.toContain(convite?.token_hash ?? 'sem-hash');
  });

  it('ADMAUTH-47 o convite que falhou no envio não grava auditoria', async () => {
    falharEnvio = true;
    await convidar('sem-auditoria47@kofi.test');
    expect(await obterPrisma().auditoria.count({ where: { acao: 'admin.convite_criado', depois_json: { path: ['email'], equals: 'sem-auditoria47@kofi.test' } } })).toBe(0);
  });
});
