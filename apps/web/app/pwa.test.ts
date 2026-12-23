import { unstable_doesMiddlewareMatch } from 'next/experimental/testing/server';
import { describe, expect, it } from 'vitest';
import { config } from '../proxy';
import { GET } from './icones/[tamanho]/route';
import manifest from './manifest';

/** Largura e altura de um PNG, lidas do cabeçalho IHDR (bytes 16 a 23). */
async function tamanhoDoPng(resposta: Response): Promise<{ largura: number; altura: number; assinatura: string }> {
  const bytes = new DataView(await resposta.arrayBuffer());
  const assinatura = [1, 2, 3].map((i) => String.fromCharCode(bytes.getUint8(i))).join('');
  return { largura: bytes.getUint32(16), altura: bytes.getUint32(20), assinatura };
}

function pedirIcone(caminho: string) {
  const tamanho = caminho.replace('/icones/', '');
  return GET(new Request(`http://localhost:3000${caminho}`), { params: Promise.resolve({ tamanho }) });
}

describe('PWA', () => {
  it('CASCA-42 o manifest traz nome, início, exibição, idioma, cores e os ícones 192, 512 e 512 maskable', () => {
    const { icons, ...campos } = manifest();
    expect(campos).toEqual({
      name: 'Kofi CACD',
      short_name: 'Kofi',
      start_url: '/inicio',
      display: 'standalone',
      lang: 'pt-BR',
      theme_color: '#0B282E',
      background_color: '#FFFFFF',
    });
    // Cada ícone como [src, sizes, type, purpose], sem outro campo.
    expect(icons?.map(({ purpose, ...resto }) => [Object.keys(resto).sort(), resto.src, resto.sizes, resto.type, purpose ?? 'any'])).toEqual([
      [['sizes', 'src', 'type'], '/icones/192', '192x192', 'image/png', 'any'],
      [['sizes', 'src', 'type'], '/icones/512', '512x512', 'image/png', 'any'],
      [['sizes', 'src', 'type'], '/icones/512-maskable', '512x512', 'image/png', 'maskable'],
    ]);
    expect(campos).not.toHaveProperty('prefer_related_applications');
  });

  it('CASCA-44 cada ícone do manifest e da página é um PNG do tamanho que declara', async () => {
    const declarados = [
      ...(manifest().icons ?? []).map(({ src, sizes }) => ({ src, sizes })),
      { src: '/icones/180', sizes: '180x180' },
    ];
    expect(declarados).toHaveLength(4);
    for (const { src, sizes } of declarados) {
      const resposta = await pedirIcone(src);
      expect(resposta.status, src).toBe(200);
      expect(resposta.headers.get('content-type'), src).toBe('image/png');
      const { largura, altura, assinatura } = await tamanhoDoPng(resposta);
      expect(assinatura, src).toBe('PNG');
      expect(`${largura}x${altura}`, src).toBe(sizes);
    }
  });

  it('CASCA-44 um tamanho que nenhum ícone declara responde 404', async () => {
    expect((await pedirIcone('/icones/64')).status).toBe(404);
  });

  it('CASCA-44 o proxy deixa passar o manifest e os ícones sem sessão, e continua conferindo as páginas', () => {
    for (const url of ['/manifest.webmanifest', '/icones/180', '/icones/192', '/icones/512', '/icones/512-maskable']) {
      expect(unstable_doesMiddlewareMatch({ config, url }), url).toBe(false);
    }
    for (const url of ['/inicio', '/admin', '/admin/questoes']) {
      expect(unstable_doesMiddlewareMatch({ config, url }), url).toBe(true);
    }
  });
});
