import { apagarSessao } from '@kofi/db';
import { obterAuth } from './auth';

export type SessaoKofi = NonNullable<Awaited<ReturnType<ReturnType<typeof obterAuth>['api']['getSession']>>>;

type LeituraSessao = { tipo: 'valida'; sessao: SessaoKofi } | { tipo: 'nenhuma'; motivo: 'sessao_outro_dispositivo' | null };

/**
 * Único leitor de sessão do proxy, dos layouts e das rotas. Sessão ausente, apagada ou de usuário
 * inativo vale como nenhuma (BASE-31, BASE-34). A encerrada pelo limite de sessões é apagada aqui e
 * devolve o motivo, que cada leitor entrega antes de ela sumir (AUTH-14).
 */
export async function lerSessao(headers: Headers): Promise<LeituraSessao> {
  const sessao = await obterAuth().api.getSession({ headers });
  if (!sessao) return { tipo: 'nenhuma', motivo: null };
  if (sessao.session.revogadaPorLimite === true) {
    await apagarSessao(sessao.session.id);
    return { tipo: 'nenhuma', motivo: 'sessao_outro_dispositivo' };
  }
  if (sessao.user.ativo === false) return { tipo: 'nenhuma', motivo: null };
  return { tipo: 'valida', sessao };
}

/** A sessão válida, ou null; para quem não precisa do motivo. */
export async function obterSessaoValida(headers: Headers): Promise<SessaoKofi | null> {
  const leitura = await lerSessao(headers);
  return leitura.tipo === 'valida' ? leitura.sessao : null;
}
