import { ImageResponse } from 'next/og';
import { Monograma } from '../monograma';

// Os ícones do manifest (192, 512, 512 maskable) e o apple-touch-icon (180). Outro caminho é 404.
const ICONES = {
  '180': { tamanho: 180, mascaravel: false },
  '192': { tamanho: 192, mascaravel: false },
  '512': { tamanho: 512, mascaravel: false },
  '512-maskable': { tamanho: 512, mascaravel: true },
} as const;

type Tamanho = keyof typeof ICONES;

export const dynamicParams = false;

export function generateStaticParams(): { tamanho: Tamanho }[] {
  return (Object.keys(ICONES) as Tamanho[]).map((tamanho) => ({ tamanho }));
}

/** PNG do ícone no tamanho do caminho (CASCA-44). */
export async function GET(_pedido: Request, { params }: { params: Promise<{ tamanho: string }> }): Promise<Response> {
  const { tamanho } = await params;
  if (!Object.hasOwn(ICONES, tamanho)) return new Response(null, { status: 404 });
  const icone = ICONES[tamanho as Tamanho];
  return new ImageResponse(<Monograma tamanho={icone.tamanho} mascaravel={icone.mascaravel} />, { width: icone.tamanho, height: icone.tamanho });
}
