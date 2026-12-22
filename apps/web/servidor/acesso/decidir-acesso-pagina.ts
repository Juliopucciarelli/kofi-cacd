import { ROTAS_PUBLICAS } from '../../navegacao/disponibilidade';
import { obterAuth } from '../auth/auth';

type SessaoKofi = NonNullable<Awaited<ReturnType<ReturnType<typeof obterAuth>['api']['getSession']>>>;

type Area = 'aluno' | 'admin';
type Redirecionar = { tipo: 'redirecionar'; para: '/' | '/inicio' | '/admin' };

/** Área de uma página logada: `/admin` e o que está abaixo dele é do Admin; o resto, do aluno. */
function areaDoCaminho(caminho: string): Area {
  return caminho === '/admin' || caminho.startsWith('/admin/') ? 'admin' : 'aluno';
}

/**
 * Regra de acesso de uma área logada: sessão → ativo → papel. Usada pelo proxy e pelos layouts.
 * O papel vem só da sessão lida no banco; nada da URL, de cabeçalho ou de outro cookie conta (CASCA-22).
 */
export async function acessoDaArea(area: Area, headers: Headers): Promise<{ tipo: 'seguir'; sessao: SessaoKofi } | Redirecionar> {
  const sessao = await obterAuth().api.getSession({ headers });
  // Sessão ausente, apagada ou de usuário inativo volta para a página inicial (CASCA-18, CASCA-19).
  if (!sessao || sessao.user.ativo === false) return { tipo: 'redirecionar', para: '/' };
  const papel = sessao.user.papel === 'admin' ? 'admin' : 'aluno';
  // Cada papel só abre a própria área e vai para a sua página inicial (CASCA-20, CASCA-21).
  if (papel !== area) return { tipo: 'redirecionar', para: papel === 'admin' ? '/admin' : '/inicio' };
  return { tipo: 'seguir', sessao };
}

/** Decide se uma página segue ou redireciona. Rota pública não consulta o banco. */
export async function decidirAcessoPagina(caminho: string, headers: Headers): Promise<{ tipo: 'seguir' } | Redirecionar> {
  if (ROTAS_PUBLICAS.includes(caminho)) return { tipo: 'seguir' };
  const acesso = await acessoDaArea(areaDoCaminho(caminho), headers);
  return acesso.tipo === 'seguir' ? { tipo: 'seguir' } : acesso;
}
