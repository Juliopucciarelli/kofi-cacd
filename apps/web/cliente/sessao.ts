import { z } from 'zod';
import { apiCliente } from './api-cliente';

const RespostaSair = z.object({ success: z.boolean() });

/** Encerra a sessão no Better Auth e volta para a página inicial (CASCA-11). Falha lança `ErroApi`. */
export async function sair(navegar: (url: string) => void = (url) => window.location.assign(url)): Promise<void> {
  await apiCliente('/api/auth/sign-out', { metodo: 'POST', corpo: {}, esquema: RespostaSair, navegar });
  navegar('/');
}
