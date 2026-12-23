import { CODIGOS_ERRO, type CodigoErro } from '@kofi/core';
import {
  apagarSessao,
  buscarUsuarioParaLogin,
  registrarAtividadeAdmin,
  registrarFalhaLogin,
  registrarLoginOk,
  sessaoRevogadaPorLimite,
  type UsuarioParaLogin,
} from '@kofi/db';
import { APIError, createAuthMiddleware, isAPIError } from 'better-auth/api';
import { z } from 'zod';
import { verificarSenha } from './senha';

const CAMINHO_LOGIN = '/sign-in/email';

// Caminhos sem sessão de admin a renovar: o próprio login e a redefinição de senha.
const SEM_ATIVIDADE = ['/sign-in/', '/request-password-reset', '/reset-password'];

const CorpoLogin = z.object({ email: z.string(), password: z.string() });

/** Erro do Kofi lançado dentro do Better Auth; `responderAuth` mantém o código (design.md, Error Handling). */
function erroDoLogin(codigo: CodigoErro): APIError {
  const { status, mensagem } = CODIGOS_ERRO[codigo];
  return new APIError(status, { code: codigo, message: mensagem });
}

function lerLogin(corpo: unknown): { email: string; senha: string } | null {
  const lido = CorpoLogin.safeParse(corpo);
  return lido.success ? { email: lido.data.email.trim().toLowerCase(), senha: lido.data.password } : null;
}

/** Desativado com a senha certa ouve que está desativado; com a errada, o mesmo que qualquer erro (ADMAUTH-08). */
async function erroDoDesativado(usuario: UsuarioParaLogin, senha: string): Promise<APIError> {
  const senhaCerta = usuario.hashSenha !== null && (await verificarSenha({ hash: usuario.hashSenha, password: senha }));
  return erroDoLogin(senhaCerta ? 'conta_desativada' : 'credenciais_invalidas');
}

/** Antes da senha: aluno, bloqueado e desativado não chegam a criar sessão (ADMAUTH-03, ADMAUTH-05, ADMAUTH-08). */
async function conferirAntesDaSenha(corpo: unknown, agora: Date): Promise<void> {
  const login = lerLogin(corpo);
  if (!login) return;
  const usuario = await buscarUsuarioParaLogin(login.email);
  if (!usuario) return;
  if (usuario.papel !== 'admin') throw erroDoLogin('credenciais_invalidas');
  // Bloqueado: recusa sem conferir a senha e sem somar tentativa.
  if (usuario.bloqueadoAte && usuario.bloqueadoAte > agora) throw erroDoLogin('acesso_bloqueado');
  if (!usuario.ativo) throw await erroDoDesativado(usuario, login.senha);
}

/**
 * Rotas do Better Auth que a sessão encerrada pelo limite ainda pode chamar: a leitura do servidor
 * (`lerSessao` precisa dela para dar o motivo), entrar de novo, sair e a página de erro. Todo o resto
 * é negado por padrão, inclusive rotas que uma versão nova trouxer (AUTH-14).
 */
function liberadaComSessaoRevogada(caminho: string): boolean {
  return ['/get-session', '/sign-out', '/error'].includes(caminho) || caminho.startsWith('/sign-in/') || caminho.startsWith('/callback/');
}

export const antesDoLogin = createAuthMiddleware(async (ctx) => {
  const agora = new Date();
  if (ctx.path === CAMINHO_LOGIN) return conferirAntesDaSenha(ctx.body, agora);
  if (SEM_ATIVIDADE.some((caminho) => ctx.path.startsWith(caminho))) return;
  // Toda leitura de sessão passa aqui, a do servidor e a das rotas /api/auth/*: 8 h parada apaga a do admin (ADMAUTH-10).
  const token = await ctx.getSignedCookie(ctx.context.authCookies.sessionToken.name, ctx.context.secret);
  if (!token) return;
  if (!liberadaComSessaoRevogada(ctx.path) && (await sessaoRevogadaPorLimite(token))) throw erroDoLogin('sessao_outro_dispositivo');
  await registrarAtividadeAdmin(token, agora);
});

/** Senha errada de admin ativo conta para o bloqueio; a 5ª já responde que bloqueou (ADMAUTH-04). */
async function contarFalha(corpo: unknown): Promise<void> {
  const login = lerLogin(corpo);
  const usuario = login && (await buscarUsuarioParaLogin(login.email));
  if (!usuario || usuario.papel !== 'admin' || !usuario.ativo) return;
  const { bloqueado } = await registrarFalhaLogin(usuario.id, new Date());
  if (bloqueado) throw erroDoLogin('acesso_bloqueado');
}

/**
 * Login aceito só vale se o admin continua ativo e sem bloqueio quando a sessão já existe: um pedido em
 * paralelo pode ter bloqueado, ou alguém desativado, depois da conferência de antes (N1).
 */
async function confirmarLogin(sessao: { session: { id: string }; user: { id: string } }, corpo: unknown): Promise<void> {
  if (await registrarLoginOk(sessao.user.id, new Date())) return;
  await apagarSessao(sessao.session.id);
  const login = lerLogin(corpo);
  const usuario = login && (await buscarUsuarioParaLogin(login.email));
  throw erroDoLogin(usuario?.ativo === false ? 'conta_desativada' : 'acesso_bloqueado');
}

export const depoisDoLogin = createAuthMiddleware(async (ctx) => {
  if (ctx.path !== CAMINHO_LOGIN) return;
  const retorno = ctx.context.returned;
  if (isAPIError(retorno) && retorno.body?.code === 'INVALID_EMAIL_OR_PASSWORD') return contarFalha(ctx.body);
  const sessaoNova = ctx.context.newSession;
  if (sessaoNova) await confirmarLogin(sessaoNova, ctx.body);
});
