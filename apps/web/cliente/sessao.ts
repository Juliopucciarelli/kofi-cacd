import { z } from 'zod';
import { apiCliente } from './api-cliente';

const RespostaSair = z.object({ success: z.boolean() });
const RespostaEntrarSocial = z.object({ url: z.url() });

/**
 * Começa o login do aluno no Google (AUTH-02): o Better Auth devolve a URL de autorização. A volta é
 * em `/inicio`; qualquer recusa volta para `/` com `?error=<código>`. Falha lança `ErroApi`.
 */
export async function entrarComGoogle(navegar: (url: string) => void = (url) => window.location.assign(url)): Promise<void> {
  const { url } = await apiCliente('/api/auth/sign-in/social', {
    metodo: 'POST',
    corpo: { provider: 'google', callbackURL: '/inicio', errorCallbackURL: '/' },
    esquema: RespostaEntrarSocial,
    navegar,
  });
  navegar(url);
}

/**
 * Encerra a sessão no Better Auth e vai para o destino da área: a página inicial para o aluno
 * (CASCA-11), o login do Admin para o admin (ADMAUTH-11). Falha lança `ErroApi`.
 */
export async function sair(navegar: (url: string) => void = (url) => window.location.assign(url), destino: '/' | '/admin/entrar' = '/'): Promise<void> {
  await apiCliente('/api/auth/sign-out', { metodo: 'POST', corpo: {}, esquema: RespostaSair, navegar });
  navegar(destino);
}
