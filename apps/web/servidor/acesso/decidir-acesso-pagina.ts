import { PREFIXOS_PUBLICOS, ROTAS_PUBLICAS } from '../../navegacao/disponibilidade';
import { obterSessaoValida, type SessaoKofi } from '../auth/sessao-valida';

type Area = 'aluno' | 'admin';
type Redirecionar = { tipo: 'redirecionar'; para: '/' | '/inicio' | '/admin' | '/admin/entrar' };

/** Área de uma página logada: `/admin` e o que está abaixo dele é do Admin; o resto, do aluno. */
function areaDoCaminho(caminho: string): Area {
  return caminho === '/admin' || caminho.startsWith('/admin/') ? 'admin' : 'aluno';
}

/** Página aberta a quem não entrou: as da lista e as que começam por um prefixo público (ADMAUTH-01). */
function ehPublica(caminho: string): boolean {
  return ROTAS_PUBLICAS.includes(caminho) || PREFIXOS_PUBLICOS.some((prefixo) => caminho.startsWith(prefixo));
}

/**
 * Regra de acesso de uma área logada: sessão → ativo → papel. Usada pelo proxy e pelos layouts.
 * O papel vem só da sessão lida no banco; nada da URL, de cabeçalho ou de outro cookie conta (CASCA-22).
 */
export async function acessoDaArea(area: Area, headers: Headers): Promise<{ tipo: 'seguir'; sessao: SessaoKofi } | Redirecionar> {
  const sessao = await obterSessaoValida(headers);
  // Sem sessão válida: o Admin vai para o login dele (ADMAUTH-01); o aluno, para a página inicial (CASCA-18).
  if (!sessao) return { tipo: 'redirecionar', para: area === 'admin' ? '/admin/entrar' : '/' };
  const papel = sessao.user.papel === 'admin' ? 'admin' : 'aluno';
  // Cada papel só abre a própria área e vai para a sua página inicial (CASCA-20, CASCA-21).
  if (papel !== area) return { tipo: 'redirecionar', para: papel === 'admin' ? '/admin' : '/inicio' };
  return { tipo: 'seguir', sessao };
}

/** Página de entrada: quem já entrou vai para a página inicial da própria área (AUTH-10). */
async function decidirEntrada(headers: Headers): Promise<{ tipo: 'seguir' } | Redirecionar> {
  const sessao = await obterSessaoValida(headers);
  if (!sessao) return { tipo: 'seguir' };
  return { tipo: 'redirecionar', para: sessao.user.papel === 'admin' ? '/admin' : '/inicio' };
}

/** Decide se uma página segue ou redireciona. Rota pública não consulta o banco, salvo a entrada `/`. */
export async function decidirAcessoPagina(caminho: string, headers: Headers): Promise<{ tipo: 'seguir' } | Redirecionar> {
  if (caminho === '/') return decidirEntrada(headers);
  if (ehPublica(caminho)) return { tipo: 'seguir' };
  const acesso = await acessoDaArea(areaDoCaminho(caminho), headers);
  return acesso.tipo === 'seguir' ? { tipo: 'seguir' } : acesso;
}
