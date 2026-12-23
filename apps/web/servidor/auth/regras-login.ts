import { CODIGOS_ERRO, type CodigoErro } from '@kofi/core';
import { buscarUsuarioParaLogin, registrarLoginOk } from '@kofi/db';
import { APIError } from 'better-auth/api';
import { z } from 'zod';

const CAMINHO_LOGIN = '/sign-in/email';

/** Contexto que os hooks do Better Auth recebem; só o que as regras do login leem. */
interface ContextoHook {
  path?: string;
  body?: unknown;
  context: { newSession?: { user: { id: string } } | null };
}

const CorpoLogin = z.object({ email: z.string() });

/** Erro do Kofi lançado dentro do Better Auth; `responderAuth` mantém o código (design.md, Error Handling). */
function erroDoLogin(codigo: CodigoErro): APIError {
  const { status, mensagem } = CODIGOS_ERRO[codigo];
  return new APIError(status, { code: codigo, message: mensagem });
}

function emailDoLogin(corpo: unknown): string | null {
  const lido = CorpoLogin.safeParse(corpo);
  return lido.success ? lido.data.email.trim().toLowerCase() : null;
}

/** Antes da senha: e-mail de aluno é recusado como credencial errada (ADMAUTH-03, N5). */
export async function antesDoLogin(ctx: ContextoHook): Promise<void> {
  if (ctx.path !== CAMINHO_LOGIN) return;
  const email = emailDoLogin(ctx.body);
  if (!email) return;
  const usuario = await buscarUsuarioParaLogin(email);
  if (usuario && usuario.papel !== 'admin') throw erroDoLogin('credenciais_invalidas');
}

/** Depois do Better Auth: login aceito zera as falhas e grava o último acesso (ADMAUTH-06). */
export async function depoisDoLogin(ctx: ContextoHook): Promise<void> {
  if (ctx.path !== CAMINHO_LOGIN) return;
  const sessaoNova = ctx.context.newSession;
  if (sessaoNova) await registrarLoginOk(sessaoNova.user.id, new Date());
}
