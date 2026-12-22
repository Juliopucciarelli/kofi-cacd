import { ROTAS_PUBLICAS } from '../../navegacao/disponibilidade';
import { obterAuth } from '../auth/auth';

type SessaoKofi = NonNullable<Awaited<ReturnType<ReturnType<typeof obterAuth>['api']['getSession']>>>;

type Redirecionar = { tipo: 'redirecionar'; para: '/' };

/** Regra de acesso de uma área logada, a mesma do rotaAluno: sessão → ativo. Usada pelo proxy e pelos layouts. */
export async function acessoDaArea(headers: Headers): Promise<{ tipo: 'seguir'; sessao: SessaoKofi } | Redirecionar> {
  const sessao = await obterAuth().api.getSession({ headers });
  // Sessão ausente, apagada ou de usuário inativo volta para a página inicial (CASCA-18).
  if (!sessao || sessao.user.ativo === false) return { tipo: 'redirecionar', para: '/' };
  return { tipo: 'seguir', sessao };
}

/** Decide se uma página segue ou redireciona. Rota pública não consulta o banco. */
export async function decidirAcessoPagina(caminho: string, headers: Headers): Promise<{ tipo: 'seguir' } | Redirecionar> {
  if (ROTAS_PUBLICAS.includes(caminho)) return { tipo: 'seguir' };
  const acesso = await acessoDaArea(headers);
  return acesso.tipo === 'seguir' ? { tipo: 'seguir' } : acesso;
}
