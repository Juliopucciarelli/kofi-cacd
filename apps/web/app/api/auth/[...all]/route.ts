import { responderAuth } from '../../../../servidor/auth/responder-auth';

// A instância do Better Auth é criada na primeira requisição, não no build.
export const dynamic = 'force-dynamic';

export function GET(requisicao: Request): Promise<Response> {
  return responderAuth(requisicao);
}

export function POST(requisicao: Request): Promise<Response> {
  return responderAuth(requisicao);
}
