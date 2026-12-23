import { MAX_SESSOES_ALUNO, TERMOS_VERSAO_ATUAL } from '@kofi/core';
import { apagarSessao, aplicarLimiteSessoesAluno, buscarAtivoDoUsuario, emailDeOutroUsuario } from '@kofi/db';
import { APIError, isAPIError } from 'better-auth/api';
import { registrarEvento } from '../eventos/registrar-evento';

// O Kofi não chama APIs do Google pelo aluno: os tokens nunca são gravados (AUTH-21, "Não guardar").
const semTokens = async () => ({ data: { accessToken: null, refreshToken: null, idToken: null } });

/**
 * Erro que o callback do Google transforma em `/?error=<codigo>`. A mensagem vai para a URL como
 * `error_description`: nunca leva detalhe interno, e a página nunca a mostra.
 */
function recusaDoLogin(codigo: 'conta_desativada' | 'login_falhou'): APIError {
  return new APIError('FORBIDDEN', { code: codigo, message: codigo });
}

/**
 * Um erro inesperado dentro de um hook seria relançado pelo callback e viraria 500; convertido em
 * `APIError`, o aluno volta para `/` com o aviso geral (AUTH-09).
 */
function comoErroDeLogin<A extends unknown[], R>(hook: (...args: A) => Promise<R>): (...args: A) => Promise<R> {
  return async (...args) => {
    try {
      return await hook(...args);
    } catch (erro) {
      if (isAPIError(erro)) throw erro;
      throw recusaDoLogin('login_falhou');
    }
  };
}

/**
 * `user.validateUserInfo`: o Better Auth chama no cadastro (`create-user`) e em todo login de conta
 * Google já existente (`sign-in`), com o que o Google devolveu, antes de gravar. Um `{ error }` vira
 * `/?error=<código>`; se a função lançar, ele recusa do mesmo jeito (`validation_failed`).
 */
export async function validarDadosDoGoogle(dados: {
  user: { id?: string; email?: string; emailVerified?: boolean };
  source: { action: string };
}): Promise<{ error: string } | undefined> {
  const { user, source } = dados;
  if (user.emailVerified !== true) return { error: 'email_nao_verificado' }; // AUTH-06
  // O e-mail do Google mudou para o de outro usuário do Kofi: gravar quebraria o UNIQUE (500) ou
  // misturaria contas. O hook de update não recebe o id do usuário; aqui ele vem (AUTH-07).
  if (source.action === 'sign-in' && user.id && user.email && (await emailDeOutroUsuario(user.email, user.id))) {
    return { error: 'login_falhou' };
  }
  return undefined;
}

/**
 * Regras do Kofi no cadastro do aluno pelo Google (req-001, design.md "Regras do cadastro e da sessão").
 * O Better Auth só aproveita o retorno de um hook `before` no formato `{ data }`, que ele junta aos
 * dados originais: cada hook devolve só as chaves que muda.
 *
 * Todo usuário criado pelo Better Auth é um aluno vindo do Google: o cadastro por e-mail está
 * desligado e os admins nascem por Prisma (`criarAdmin`).
 */
export const regrasDoAluno = {
  user: {
    create: {
      // O aceite vai com a conta, na mesma transação, com valores do servidor (AUTH-03, AUTH-22).
      before: async () => ({ data: { termosVersaoAceita: TERMOS_VERSAO_ATUAL, termosAceitoEm: new Date() } }),
      // Roda depois do commit; registrarEvento engole e registra a própria falha (AUTH-04).
      after: async (usuario: { id: string }) => {
        await registrarEvento('conta_criada', { usuarioId: usuario.id, metadados: { origem: 'google' } });
      },
    },
  },
  session: {
    create: {
      // Conta desativada não ganha sessão, por nenhum caminho (AUTH-08).
      before: comoErroDeLogin(async (sessao: { userId: string }) => {
        if ((await buscarAtivoDoUsuario(sessao.userId)) === false) throw recusaDoLogin('conta_desativada');
      }),
      // A sessão nova já está gravada: as mais antigas além de 2 saem (AUTH-14 a AUTH-16). Se o limite
      // não pôde ser aplicado, a sessão nova é apagada, para nunca haver uma 3ª válida.
      after: async (sessao: { id: string; userId: string }) => {
        try {
          await aplicarLimiteSessoesAluno(sessao.userId, new Date(), MAX_SESSOES_ALUNO);
        } catch {
          await apagarSessao(sessao.id);
          throw recusaDoLogin('login_falhou');
        }
      },
    },
  },
  account: {
    create: { before: semTokens },
    update: { before: semTokens },
  },
};
