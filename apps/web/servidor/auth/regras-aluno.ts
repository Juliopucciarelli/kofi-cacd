import { TERMOS_VERSAO_ATUAL } from '@kofi/core';
import { registrarEvento } from '../eventos/registrar-evento';

// O Kofi não chama APIs do Google pelo aluno: os tokens nunca são gravados (AUTH-21, "Não guardar").
const semTokens = async () => ({ data: { accessToken: null, refreshToken: null, idToken: null } });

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
  account: {
    create: { before: semTokens },
    update: { before: semTokens },
  },
};
