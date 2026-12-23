import { z } from 'zod';
import { apiCliente } from './api-cliente';

const RespostaSair = z.object({ success: z.boolean() });

/**
 * Encerra a sessão no Better Auth e vai para o destino da área: a página inicial para o aluno
 * (CASCA-11), o login do Admin para o admin (ADMAUTH-11). Falha lança `ErroApi`.
 */
export async function sair(navegar: (url: string) => void = (url) => window.location.assign(url), destino: '/' | '/admin/entrar' = '/'): Promise<void> {
  await apiCliente('/api/auth/sign-out', { metodo: 'POST', corpo: {}, esquema: RespostaSair, navegar });
  navegar(destino);
}
