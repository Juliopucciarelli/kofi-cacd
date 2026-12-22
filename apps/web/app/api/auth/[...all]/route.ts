import { obterAuth } from '../../../../servidor/auth/auth';

// A instância é criada na primeira requisição, não no build.
export const dynamic = 'force-dynamic';

export function GET(requisicao: Request): Promise<Response> {
  return obterAuth().handler(requisicao);
}

export function POST(requisicao: Request): Promise<Response> {
  return obterAuth().handler(requisicao);
}
