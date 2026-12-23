import { obterPrisma, semear } from '@kofi/db';
import { type ClienteEmail, definirClienteEmail, type MensagemEmail } from '@kofi/integracoes';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { convidarAdmin } from '../../../../../servidor/admins/convidar-admin';
import { responderAuth } from '../../../../../servidor/auth/responder-auth';
import { verificarSenha } from '../../../../../servidor/auth/senha';
import { pedido } from '../../../../../teste/auth';
import { criarAdminTeste, criarConviteTeste, criarUsuarioTeste } from '../../../../../teste/fabricas';
import { renderizarLayout } from '../../../../../teste/paginas';
import { usarAmbienteWebDeTeste } from '../../../../../teste/sessao';
import { POST as aceitarPost } from '../../../../api/v1/admin/convites/aceitar/route';
import PaginaConvite from './page';

// Fora do roteador do Next não há useRouter.
vi.mock('next/navigation', async (original) => ({ ...(await original<object>()), useRouter: () => ({ replace: () => undefined }) }));

const SENHA = 'senha-forte-do-convite-1';
const INVALIDO = 'Este convite não vale mais. Peça um novo convite a um administrador.';
const HORA = 60 * 60 * 1000;

// Cada chamada vem de um IP diferente, para o limite por IP da rota pública não interferir entre casos.
let proximoIp = 1;

function aceitar(corpo: Record<string, unknown>, ip = `198.51.100.${proximoIp++}`) {
  return aceitarPost(
    new Request('http://localhost:3000/api/v1/admin/convites/aceitar', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-forwarded-for': ip },
      body: JSON.stringify(corpo),
    }),
    { params: Promise.resolve({}) },
  );
}

async function renderizarConvite(token: string): Promise<string> {
  const resultado = await renderizarLayout(() => PaginaConvite({ params: Promise.resolve({ token }) }));
  return 'html' in resultado ? resultado.html : '';
}

const usuarioPorEmail = (email: string) => obterPrisma().usuarios.findUnique({ where: { email }, include: { contas: true } });
const convite = (id: string) => obterPrisma().convites_admin.findUniqueOrThrow({ where: { id } });

beforeAll(async () => {
  await semear(obterPrisma());
});

beforeEach(() => {
  usarAmbienteWebDeTeste();
});

afterEach(() => {
  vi.unstubAllEnvs();
  definirClienteEmail(undefined);
});

describe('página do convite', () => {
  it('ADMAUTH-18 link válido mostra o e-mail convidado e o formulário com nome, senha e confirmação', async () => {
    const { token } = await criarConviteTeste({ email: 'valido18@kofi.test' });
    const html = await renderizarConvite(token);
    expect(html).toContain('valido18@kofi.test');
    expect(html).toContain('<form');
    for (const rotulo of ['Nome', 'Senha', 'Confirme a senha']) expect(html).toContain(`>${rotulo}</label>`);
    expect(html).not.toContain(INVALIDO);
  });

  describe('ADMAUTH-19 link que não vale mais mostra o aviso, sem formulário', () => {
    it('ADMAUTH-19 expirado', async () => {
      const { token } = await criarConviteTeste({ email: 'expirado19@kofi.test', expiraEm: new Date(Date.now() - 1000) });
      const html = await renderizarConvite(token);
      expect(html).toContain(INVALIDO);
      expect(html).not.toContain('<form');
    });

    it('ADMAUTH-19 já aceito', async () => {
      const { token } = await criarConviteTeste({ email: 'aceito19@kofi.test', aceitoEm: new Date(Date.now() - HORA) });
      const html = await renderizarConvite(token);
      expect(html).toContain(INVALIDO);
      expect(html).not.toContain('<form');
    });

    it('ADMAUTH-19 substituído por um convite novo para o mesmo e-mail', async () => {
      const { token: antigo } = await criarConviteTeste({ email: 'substituido19@kofi.test' });
      const enviados: MensagemEmail[] = [];
      const clienteFalso: ClienteEmail = { enviar: async (mensagem) => void enviados.push(mensagem) };
      definirClienteEmail(clienteFalso);
      const { usuarioId } = await criarAdminTeste({ email: 'quem-convida19@kofi.test', senha: SENHA });
      await convidarAdmin({ atorId: usuarioId, email: 'substituido19@kofi.test', ip: null }, { BETTER_AUTH_URL: 'http://localhost:3000', RESEND_API_KEY: 'x', EMAIL_REMETENTE: 'x' });

      const html = await renderizarConvite(antigo);
      expect(html).toContain(INVALIDO);
      expect(html).not.toContain('<form');
      expect(enviados).toHaveLength(1);
    });

    it('ADMAUTH-19 token que não existe', async () => {
      const html = await renderizarConvite('token-que-nunca-existiu');
      expect(html).toContain(INVALIDO);
      expect(html).not.toContain('<form');
    });
  });
});

describe('POST /api/v1/admin/convites/aceitar', () => {
  it('ADMAUTH-20 cria o admin com a senha em Argon2id, marca aceito_em e o login com a senha nova abre a sessão', async () => {
    const { token, conviteId } = await criarConviteTeste({ email: 'novo20@kofi.test' });
    const resposta = await aceitar({ token, nome: '  Carla Nova ', senha: SENHA, confirmacao: SENHA });
    expect(resposta.status).toBe(200);
    expect(await resposta.json()).toEqual({ email: 'novo20@kofi.test' });

    const admin = await usuarioPorEmail('novo20@kofi.test');
    expect([admin?.papel, admin?.ativo, admin?.nome, admin?.email_verificado]).toEqual(['admin', true, 'Carla Nova', true]);
    const hash = admin?.contas[0]?.password ?? '';
    expect(hash).toMatch(/^\$argon2id\$/);
    expect(await verificarSenha({ hash, password: SENHA })).toBe(true);
    expect((await convite(conviteId)).aceito_em).not.toBeNull();

    const login = await responderAuth(pedido('/sign-in/email', { corpo: { email: 'novo20@kofi.test', password: SENHA } }));
    expect(login.status).toBe(200);
    expect(await obterPrisma().sessoes.count({ where: { usuario_id: admin?.id } })).toBe(1);
  });

  describe('ADMAUTH-23 entrada inválida marca o campo, sem criar usuário nem consumir o convite', () => {
    const casos: [string, string, Record<string, string>][] = [
      ['senha com 11 caracteres', 'senha', { nome: 'Ana', senha: 'onze-caract', confirmacao: 'onze-caract' }],
      ['senha com 129 caracteres', 'senha', { nome: 'Ana', senha: 'x'.repeat(129), confirmacao: 'x'.repeat(129) }],
      ['confirmação diferente', 'confirmacao', { nome: 'Ana', senha: SENHA, confirmacao: `${SENHA}x` }],
      ['nome só com espaços', 'nome', { nome: '   ', senha: SENHA, confirmacao: SENHA }],
    ];

    it.each(casos)('ADMAUTH-23 %s', async (caso, campo, dados) => {
      const email = `invalido23-${campo}-${caso.length}@kofi.test`;
      const { token, conviteId } = await criarConviteTeste({ email });
      const resposta = await aceitar({ token, ...dados });
      expect(resposta.status).toBe(400);
      const corpo = (await resposta.json()) as { erro: { codigo: string; campos: Array<{ campo: string }> } };
      expect(corpo.erro.codigo).toBe('entrada_invalida');
      expect(corpo.erro.campos.map((item) => item.campo)).toEqual([campo]);
      expect(await usuarioPorEmail(email)).toBeNull();
      expect((await convite(conviteId)).aceito_em).toBeNull();
    });
  });

  it('ADMAUTH-19 aceitar um convite que não vale mais responde com a mensagem de convite inválido', async () => {
    const { token } = await criarConviteTeste({ email: 'expirado-api19@kofi.test', expiraEm: new Date(Date.now() - 1000) });
    const resposta = await aceitar({ token, nome: 'Ana', senha: SENHA, confirmacao: SENHA });
    expect(resposta.status).toBe(410);
    expect(await resposta.json()).toEqual({ erro: { codigo: 'convite_invalido', mensagem: INVALIDO } });
    expect(await usuarioPorEmail('expirado-api19@kofi.test')).toBeNull();
  });

  it('ADMAUTH-48 dois aceites ao mesmo tempo criam uma conta só e a outra resposta é a de convite inválido', async () => {
    const { token } = await criarConviteTeste({ email: 'corrida48@kofi.test' });
    const respostas = await Promise.all([
      aceitar({ token, nome: 'Primeira', senha: SENHA, confirmacao: SENHA }),
      aceitar({ token, nome: 'Segunda', senha: SENHA, confirmacao: SENHA }),
    ]);
    expect(respostas.map((resposta) => resposta.status).sort()).toEqual([200, 410]);
    const recusada = respostas.find((resposta) => resposta.status === 410);
    expect(await recusada?.json()).toEqual({ erro: { codigo: 'convite_invalido', mensagem: INVALIDO } });
    expect(await obterPrisma().usuarios.count({ where: { email: 'corrida48@kofi.test' } })).toBe(1);
  });

  it('ADMAUTH-20 e-mail que virou conta depois do convite é recusado e o convite não é consumido', async () => {
    const { token, conviteId } = await criarConviteTeste({ email: 'ja-tem-conta20@kofi.test' });
    await criarUsuarioTeste({ email: 'ja-tem-conta20@kofi.test', senha: SENHA, papel: 'aluno' });
    const resposta = await aceitar({ token, nome: 'Ana', senha: SENHA, confirmacao: SENHA });
    expect(resposta.status).toBe(409);
    expect((await convite(conviteId)).aceito_em).toBeNull();
  });

  it('ADMAUTH-47 o convite aceito grava a auditoria com o novo admin, o IP e sem a senha nem o token', async () => {
    const { token } = await criarConviteTeste({ email: 'auditado-aceite47@kofi.test' });
    await aceitar({ token, nome: 'Davi', senha: SENHA, confirmacao: SENHA }, '203.0.113.47');
    const admin = await usuarioPorEmail('auditado-aceite47@kofi.test');
    const linhas = await obterPrisma().auditoria.findMany({ where: { acao: 'admin.convite_aceito', entidade_id: admin?.id } });
    expect(linhas).toHaveLength(1);
    expect(linhas[0]).toMatchObject({
      ator_id: admin?.id,
      entidade: 'usuarios',
      antes_json: null,
      depois_json: { email: 'auditado-aceite47@kofi.test', nome: 'Davi', ativo: true },
      ip_address: '203.0.113.47',
    });
    const texto = JSON.stringify(linhas);
    expect(texto).not.toContain(SENHA);
    expect(texto).not.toContain(token);
  });

  it('AD-012 a rota pública conta as requisições por IP com o limite do login', async () => {
    const ip = '192.0.2.12';
    const statuses: number[] = [];
    for (let vez = 0; vez < 11; vez++) statuses.push((await aceitar({ token: 'qualquer', nome: 'Ana', senha: SENHA, confirmacao: SENHA }, ip)).status);
    expect(statuses.slice(0, 10).every((status) => status === 410)).toBe(true);
    expect(statuses[10]).toBe(429);
  });
});
