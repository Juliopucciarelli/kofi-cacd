import { compile } from '@tailwindcss/node';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const pasta = dirname(fileURLToPath(import.meta.url));

/** Compila o Tailwind com os tokens do Kofi, como o globals.css do web, e gera as classes pedidas. */
async function gerar(classes: string[]): Promise<string> {
  const compilador = await compile("@import 'tailwindcss';\n@import './tokens.css';", {
    base: pasta,
    onDependency: () => {},
  });
  return compilador.build(classes);
}

describe('tokens do design system', () => {
  it('CASCA-01 o build gera as classes dos tokens do Kofi', async () => {
    const css = await gerar([
      'bg-primaria',
      'text-texto',
      'text-texto-apagado',
      'border-borda',
      'rounded-cartao',
      'rounded-controle',
      'shadow-flutuante',
      'max-w-conteudo',
      'max-w-leitura',
      'text-corpo',
      'text-display',
    ]);
    expect(css).toMatch(/\.bg-primaria \{\s*background-color: var\(--color-primaria\)/);
    expect(css).toMatch(/\.text-texto \{\s*color: var\(--color-texto\)/);
    expect(css).toMatch(/\.text-texto-apagado \{\s*color: var\(--color-texto-apagado\)/);
    expect(css).toMatch(/\.border-borda \{\s*border-color: var\(--color-borda\)/);
    expect(css).toMatch(/\.rounded-cartao \{\s*border-radius: var\(--radius-cartao\)/);
    expect(css).toMatch(/\.rounded-controle \{\s*border-radius: var\(--radius-controle\)/);
    expect(css).toMatch(/\.shadow-flutuante \{/);
    expect(css).toMatch(/\.max-w-conteudo \{\s*max-width: var\(--container-conteudo\)/);
    expect(css).toMatch(/\.max-w-leitura \{\s*max-width: var\(--container-leitura\)/);
    expect(css).toMatch(/\.text-corpo \{\s*font-size: var\(--text-corpo\)/);
    expect(css).toMatch(/\.text-display \{\s*font-size: var\(--text-display\)/);
    // Os valores do §8 chegam ao tema.
    expect(css).toContain('--color-primaria: var(--color-esmeralda-700)');
    expect(css).toContain('--color-esmeralda-700: #1E7358');
    expect(css).toContain('--color-texto-apagado: #5C7074');
    expect(css).toContain('--radius-cartao: 12px');
    expect(css).toContain('--container-leitura: 68ch');
    expect(css).toContain('--text-display: 2.25rem');
  });

  it('CASCA-02 o build não gera regra para as cores da paleta padrão do Tailwind', async () => {
    const css = await gerar(['bg-blue-600', 'text-gray-500', 'bg-primaria']);
    expect(css).not.toContain('.bg-blue-600');
    expect(css).not.toContain('.text-gray-500');
    expect(css).not.toContain('--color-blue-600');
    // Controle: o mesmo build gera a classe do Kofi.
    expect(css).toContain('.bg-primaria');
  });
});
