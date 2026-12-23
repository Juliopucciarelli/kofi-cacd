import { type AmbienteWeb, AmbienteWeb as EsquemaAmbienteWeb, lerAmbiente } from '@kofi/contracts';
import { nomePadraoDoEmail, REDEFINICAO_SENHA_VALIDADE_SEG, SESSAO_ALUNO_VALIDADE_SEG } from '@kofi/core';
import { consumirLimite, lerConfiguracao, obterPrisma } from '@kofi/db';
import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { aoRedefinirSenha, enviarLinkRedefinicao } from './redefinicao';
import { regrasDoAluno, validarDadosDoGoogle } from './regras-aluno';
import { antesDoLogin, depoisDoLogin } from './regras-login';
import { hashSenha, verificarSenha } from './senha';

async function consumirLimitePorRegra(chave: string, regra: { window: number; max: number }) {
  const { permitido, retryAfterSeg } = await consumirLimite(chave, regra.window, regra.max);
  return { allowed: permitido, retryAfter: retryAfterSeg };
}

async function limiteDoLogin() {
  return { window: 60, max: await lerConfiguracao('limite_login_por_minuto') };
}

/** Configuração única do Better Auth sobre as tabelas do Kofi (BASE-18, BASE-24 a BASE-29). */
export function criarAuth(ambiente: AmbienteWeb) {
  const google =
    ambiente.GOOGLE_CLIENT_ID && ambiente.GOOGLE_CLIENT_SECRET
      ? {
          google: {
            clientId: ambiente.GOOGLE_CLIENT_ID,
            clientSecret: ambiente.GOOGLE_CLIENT_SECRET,
            // A cada login, nome, e-mail e foto vêm do Google; o aluno é achado pelo sub (AUTH-05).
            overrideUserInfoOnSignIn: true,
            // O Google não garante `name`; a conta precisa de um (AUTH-11).
            mapProfileToUser: (perfil: { name?: string; email: string }) => ({ name: perfil.name?.trim() || nomePadraoDoEmail(perfil.email) }),
          },
        }
      : undefined;

  return betterAuth({
    baseURL: ambiente.BETTER_AUTH_URL,
    secret: ambiente.BETTER_AUTH_SECRET,
    // Com transação, usuário e conta Google são gravados juntos: sem ela, o runWithTransaction do
    // Better Auth grava um de cada vez (AUTH-22).
    database: prismaAdapter(obterPrisma(), { provider: 'postgresql', transaction: true }),
    // O Prisma gera o id em UUID v7 (@default(uuid(7)), AD-001).
    advanced: { database: { generateId: false } },
    user: {
      modelName: 'usuarios',
      fields: {
        name: 'nome',
        emailVerified: 'email_verificado',
        image: 'imagem_url',
        createdAt: 'created_at',
        updatedAt: 'updated_at',
      },
      // O papel nunca vem do cliente: o banco põe 'aluno' (BASE-28, N6).
      additionalFields: {
        papel: { type: 'string', input: false, required: false, defaultValue: 'aluno' },
        ativo: { type: 'boolean', input: false, required: false, defaultValue: true },
        // Gravados só pelo hook do cadastro do aluno (AUTH-03).
        termosVersaoAceita: { type: 'string', fieldName: 'termos_versao_aceita', input: false, required: false },
        termosAceitoEm: { type: 'date', fieldName: 'termos_aceito_em', input: false, required: false },
      },
      // E-mail não verificado e e-mail de outro usuário, no cadastro e em todo login Google (AUTH-06, AUTH-07).
      validateUserInfo: validarDadosDoGoogle,
    },
    session: {
      modelName: 'sessoes',
      fields: {
        userId: 'usuario_id',
        expiresAt: 'expires_at',
        ipAddress: 'ip_address',
        userAgent: 'user_agent',
        createdAt: 'created_at',
        updatedAt: 'updated_at',
      },
      // cookieCache fica desligado: a sessão é lida do banco a cada requisição (BASE-27, N7).
      // 30 dias desde o login, e o uso não estende o prazo (AUTH-12).
      expiresIn: SESSAO_ALUNO_VALIDADE_SEG,
      disableSessionRefresh: true,
      // Marcada pelo limite de 2 sessões do aluno; quem lê a sessão mostra o motivo (AUTH-14).
      additionalFields: {
        revogadaPorLimite: { type: 'boolean', fieldName: 'revogada_por_limite', input: false, required: false, defaultValue: false },
      },
    },
    account: {
      modelName: 'contas',
      fields: {
        userId: 'usuario_id',
        accountId: 'account_id',
        providerId: 'provider_id',
        accessToken: 'access_token',
        refreshToken: 'refresh_token',
        idToken: 'id_token',
        accessTokenExpiresAt: 'access_token_expires_at',
        refreshTokenExpiresAt: 'refresh_token_expires_at',
        createdAt: 'created_at',
        updatedAt: 'updated_at',
      },
      // Nenhum vínculo entre contas: nem o implícito, pelo e-mail no login Google, nem o pedido em
      // /link-social por quem já está logado. Login Google com e-mail existente é recusado (Q3, BASE-26, N5).
      accountLinking: { enabled: false, disableImplicitLinking: true },
    },
    verification: {
      modelName: 'verificacoes',
      fields: {
        identifier: 'identificador',
        value: 'valor',
        expiresAt: 'expires_at',
        createdAt: 'created_at',
        updatedAt: 'updated_at',
      },
      // O token de redefinição vai ao banco só como hash (N2).
      storeIdentifier: 'hashed',
    },
    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
      minPasswordLength: 12,
      password: { hash: hashSenha, verify: verificarSenha },
      // Redefinição de senha do Admin (ADMAUTH-24 a ADMAUTH-29, ADMAUTH-54).
      resetPasswordTokenExpiresIn: REDEFINICAO_SENHA_VALIDADE_SEG,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: (dados) => enviarLinkRedefinicao(dados, ambiente),
      onPasswordReset: aoRedefinirSenha,
    },
    // Contador no Postgres, ligado em todo ambiente; login limitado por IP (BASE-30, AD-004).
    rateLimit: {
      enabled: true,
      window: 60,
      customStorage: { consume: (chave, regra) => consumirLimitePorRegra(`auth:${chave}`, regra) },
      customRules: {
        '/sign-in/*': limiteDoLogin,
        // O padrão do Better Auth seria 3 por minuto; a spec pede o mesmo limite do login (ADMAUTH-29).
        '/request-password-reset': limiteDoLogin,
      },
    },
    // Regras do login do Admin (req-015, design.md "Hooks de login").
    hooks: { before: antesDoLogin, after: depoisDoLogin },
    // Regras do login do aluno pelo Google (req-001).
    databaseHooks: regrasDoAluno,
    // Erros do callback antes de ler o state (state ausente ou inválido, banco fora) também voltam
    // para a página de entrada, nunca para a página de erro do Better Auth (AUTH-09).
    onAPIError: { errorURL: new URL('/', ambiente.BETTER_AUTH_URL).toString() },
    ...(google ? { socialProviders: google } : {}),
  });
}

let instancia: ReturnType<typeof criarAuth> | undefined;

/** A instância do processo, criada na primeira requisição com o ambiente validado. */
export function obterAuth(): ReturnType<typeof criarAuth> {
  instancia ??= criarAuth(lerAmbiente(EsquemaAmbienteWeb, process.env));
  return instancia;
}
