import { obterAuth } from './auth';

export type SessaoKofi = NonNullable<Awaited<ReturnType<ReturnType<typeof obterAuth>['api']['getSession']>>>;

/**
 * Único leitor de sessão do proxy, dos layouts e das rotas. Sessão ausente, apagada ou de
 * usuário inativo vale como nenhuma (BASE-31, BASE-34).
 */
export async function obterSessaoValida(headers: Headers): Promise<SessaoKofi | null> {
  const sessao = await obterAuth().api.getSession({ headers });
  if (!sessao || sessao.user.ativo === false) return null;
  return sessao;
}
