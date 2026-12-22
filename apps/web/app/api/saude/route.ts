import { verificarBanco } from '@kofi/db';

export const dynamic = 'force-dynamic';

// BASE-51: rota pública para o monitor externo (NFR-004).
export async function GET(): Promise<Response> {
  const bancoResponde = await verificarBanco();
  if (bancoResponde) return Response.json({ status: 'ok' }, { status: 200 });
  return Response.json({ status: 'indisponivel' }, { status: 503 });
}
