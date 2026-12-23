import { createHash } from 'node:crypto';
import { obterPrisma, semear } from '@kofi/db';
import { definirCapturador, definirClienteEmail, type MensagemEmail } from '@kofi/integracoes';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { POST as desativarPost } from '../../app/api/v1/admin/admins/[id]/desativar/route';
import { POST as reativarPost } from '../../app/api/v1/admin/admins/[id]/reativar/route';
import { POST as aceitarPost } from '../../app/api/v1/admin/convites/aceitar/route';
import { POST as convidarPost } from '../../app/api/v1/admin/convites/route';
import { cookiesDe, pedido } from '../../teste/auth';
import { usarAmbienteWebDeTeste } from '../../teste/sessao';
import { responderAuth } from '../auth/responder-auth';
import { logger } from '../log';
import { garantirPrimeiroAdmin } from './garantir-primeiro-admin';

// Os seis registros de ADMAUTH-47 e a varredura de ADMAUTH-46 saem dos mesmos fluxos reais, rodados uma vez.
const IP = '203.0.113.46';
const SENHA_PRIMEIRO = 'senha-do-primeiro-admin-46';
const SENHA_CONVIDADO = 'senha-do-convidado-admin-46';
const SENHA_NOVA = 'senha-redefinida-admin-46';

const enviados: MensagemEmail[] = [];
const respostas: string[] = [];
const sentry: string[] = [];
const logs: string[] = [];
let primeiroId = '';
let convidadoId = '';
let tokenConvite = '';
let tokenRedefinicao = '';

async function guardar(resposta: Response | Promise<Response>): Promise<Response> {
  const pronta = await resposta;
  respostas.push(await pronta.clone().text());
  return pronta;
}

function chamar(rota: typeof convidarPost, caminho: string, opcoes: { cookie?: string; corpo?: unknown; id?: string } = {}) {
  const cabecalhos: Record<string, string> = { 'x-forwarded-for': IP, 'content-type': 'application/json' };
  if (opcoes.cookie) cabecalhos.cookie = opcoes.cookie;
  return guardar(
    rota(new Request(`http://localhost:3000${caminho}`, { method: 'POST', headers: cabecalhos, body: JSON.stringify(opcoes.corpo ?? {}) }), {
      params: Promise.resolve(opcoes.id ? { id: opcoes.id } : {}),
    }),
  );
}

const ultimoToken = (padrao: RegExp) => padrao.exec(enviados.at(-1)?.texto ?? '')?.[1] ?? '';

beforeAll(async () => {
  await semear(obterPrisma());
  usarAmbienteWebDeTeste();
  vi.stubEnv('RESEND_API_KEY', 're_teste');
  vi.stubEnv('EMAIL_REMETENTE', 'Kofi CACD <nao-responda@kofi.test>');
  definirClienteEmail({ enviar: async (mensagem) => void enviados.push(mensagem) });
  definirCapturador((erro, contexto) => void sentry.push(`${String(erro)} ${(erro as Error)?.stack ?? ''} ${JSON.stringify(contexto ?? {})}`));
  for (const nivel of ['trace', 'debug', 'info', 'warn', 'error', 'fatal'] as const) {
    vi.spyOn(logger, nivel).mockImplementation(((...args: unknown[]) => void logs.push(JSON.stringify(args))) as never);
  }

  // 1. Primeiro admin pelas variáveis de ambiente.
  await garantirPrimeiroAdmin({ ADMIN_EMAIL: 'primeiro46@kofi.test', ADMIN_SENHA: SENHA_PRIMEIRO, ADMIN_NOME: 'Primeira Admin' });
  primeiroId = (await obterPrisma().usuarios.findUniqueOrThrow({ where: { email: 'primeiro46@kofi.test' } })).id;
  const login = await guardar(responderAuth(pedido('/sign-in/email', { corpo: { email: 'primeiro46@kofi.test', password: SENHA_PRIMEIRO }, ip: IP })));
  const cookie = cookiesDe(login);

  // 2. Convite criado e aceito.
  await chamar(convidarPost, '/api/v1/admin/convites', { cookie, corpo: { email: 'convidado46@kofi.test' } });
  tokenConvite = ultimoToken(/\/admin\/convite\/([A-Za-z0-9_-]+)/);
  await chamar(aceitarPost, '/api/v1/admin/convites/aceitar', {
    corpo: { token: tokenConvite, nome: 'Convidado 46', senha: SENHA_CONVIDADO, confirmacao: SENHA_CONVIDADO },
  });
  convidadoId = (await obterPrisma().usuarios.findUniqueOrThrow({ where: { email: 'convidado46@kofi.test' } })).id;

  // 3. Desativado e reativado.
  await chamar(desativarPost, `/api/v1/admin/admins/${convidadoId}/desativar`, { cookie, id: convidadoId });
  await chamar(reativarPost, `/api/v1/admin/admins/${convidadoId}/reativar`, { cookie, id: convidadoId });

  // 4. Senha redefinida pelo link.
  await guardar(responderAuth(pedido('/request-password-reset', { corpo: { email: 'primeiro46@kofi.test', redirectTo: '/admin/redefinir-senha' }, ip: IP })));
  tokenRedefinicao = ultimoToken(/\/api\/auth\/reset-password\/([^?\s"]+)\?callbackURL=/);
  await guardar(responderAuth(pedido('/reset-password', { corpo: { newPassword: SENHA_NOVA, token: tokenRedefinicao }, ip: IP })));
});

afterAll(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  definirClienteEmail(undefined);
  definirCapturador(() => undefined);
});

describe('registros da gestão de admins', () => {
  it('ADMAUTH-47 as seis ações gravam ator, ação, alvo, antes, depois e IP', async () => {
    const linhas = await obterPrisma().auditoria.findMany({ orderBy: [{ created_at: 'asc' }, { id: 'asc' }] });
    const convite = await obterPrisma().convites_admin.findFirstOrThrow({ where: { email: 'convidado46@kofi.test' } });
    expect(linhas.map((l) => [l.acao, l.ator_id, l.entidade, l.entidade_id, l.ip_address])).toEqual([
      ['admin.criado_por_ambiente', null, 'usuarios', primeiroId, null],
      ['admin.convite_criado', primeiroId, 'convites_admin', convite.id, IP],
      ['admin.convite_aceito', convidadoId, 'usuarios', convidadoId, IP],
      ['admin.desativado', primeiroId, 'usuarios', convidadoId, IP],
      ['admin.reativado', primeiroId, 'usuarios', convidadoId, IP],
      ['admin.senha_redefinida', primeiroId, 'usuarios', primeiroId, IP],
    ]);
    // Antes e depois só levam campos da lista fechada (N4).
    const campos = new Set(linhas.flatMap((l) => [l.antes_json, l.depois_json]).flatMap((lado) => Object.keys(lado ?? {})));
    expect([...campos].every((campo) => ['email', 'nome', 'ativo', 'expira_em'].includes(campo))).toBe(true);
    expect(linhas.every((l) => l.depois_json !== null)).toBe(true);
  });

  it('ADMAUTH-46 senha, hash e tokens não aparecem no log, na auditoria, nas respostas nem no Sentry; o token só no e-mail', async () => {
    expect([tokenConvite.length, tokenRedefinicao.length].every((tamanho) => tamanho > 20)).toBe(true);
    expect(enviados.map((mensagem) => mensagem.texto.includes(tokenConvite) || mensagem.texto.includes(tokenRedefinicao))).toEqual([true, true]);

    const hashes = (await obterPrisma().contas.findMany({ where: { usuario_id: { in: [primeiroId, convidadoId] } } })).map((c) => c.password ?? '');
    const sha256 = (valor: string) => createHash('sha256').update(valor).digest('hex');
    const segredos = [tokenConvite, tokenRedefinicao, sha256(tokenConvite), SENHA_PRIMEIRO, SENHA_CONVIDADO, SENHA_NOVA, ...hashes];
    expect(hashes.filter(Boolean)).toHaveLength(2);

    const auditoria = JSON.stringify(await obterPrisma().auditoria.findMany());
    const lugares = { log: logs.join('\n'), auditoria, respostas: respostas.join('\n'), sentry: sentry.join('\n') };
    expect(respostas).toHaveLength(7);
    for (const [lugar, texto] of Object.entries(lugares)) {
      expect(segredos.filter((segredo) => texto.includes(segredo)), lugar).toEqual([]);
    }
  });
});
