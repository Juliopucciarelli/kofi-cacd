import { type NextRequest, NextResponse } from 'next/server';
import { decidirAcessoPagina } from './servidor/acesso/decidir-acesso-pagina';

/** Confere o acesso de toda página, inclusive na navegação interna (RSC). As APIs conferem por conta própria. */
export async function proxy(req: NextRequest): Promise<NextResponse> {
  const decisao = await decidirAcessoPagina(req.nextUrl.pathname, req.headers);
  return decisao.tipo === 'redirecionar' ? NextResponse.redirect(new URL(decisao.para, req.url)) : NextResponse.next();
}

export const config = {
  // Fora: APIs, arquivos do Next, ícones do PWA e arquivos com extensão (o manifest é /manifest.webmanifest).
  matcher: ['/((?!api|_next|icones/|.*\\..*).*)'],
};
