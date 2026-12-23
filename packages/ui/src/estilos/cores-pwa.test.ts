import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { COR_FUNDO, COR_TEMA } from './cores-pwa';

const tokens = readFileSync(new URL('./tokens.css', import.meta.url), 'utf8');

/** O valor de um token no bloco `@theme` (tema claro). */
function token(nome: string): string | undefined {
  return new RegExp(`--color-${nome}:\\s*([^;]+);`).exec(tokens)?.[1]?.trim();
}

describe('cores do PWA', () => {
  it('CASCA-42 theme_color é o petroleo-900 e background_color é o fundo claro do tokens.css', () => {
    expect(COR_TEMA).toBe('#0B282E');
    expect(COR_FUNDO).toBe('#FFFFFF');
    expect(token('petroleo-900')).toBe(COR_TEMA);
    expect(token('fundo')).toBe(COR_FUNDO);
  });
});
