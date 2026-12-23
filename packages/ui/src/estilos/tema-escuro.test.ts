import { compile } from '@tailwindcss/node';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { CORES_CLARO, CORES_ESCURO, corResolvida, ehEscala } from './leitor-tokens';

/** Contraste WCAG entre duas cores hexadecimais. */
function contraste(a: string, b: string): number {
  const luminancia = (hex: string) => {
    const [r = 0, g = 0, b2 = 0] = [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b2;
  };
  const [maior, menor] = [luminancia(a), luminancia(b)].sort((x, y) => y - x) as [number, number];
  return (maior + 0.05) / (menor + 0.05);
}

/** Os pares de front-design-system.md §2, "Tema escuro": [frente, fundo, mínimo]. */
function pares(): [string, string, number][] {
  const lista: [string, string, number][] = [];
  const superficies = ['fundo', 'fundo-destaque', 'fundo-sutil', 'fundo-hover'];
  for (const texto of ['texto', 'texto-leitura', 'texto-secundario', 'texto-apagado', 'primaria']) {
    for (const superficie of superficies) lista.push([texto, superficie, 4.5]);
  }
  // Trilha Avançada: areia-base sobre fundo-marca (Mapeamento obrigatório).
  lista.push(['areia-base', 'fundo-marca', 4.5]);
  lista.push(['texto-inverso', 'primaria', 4.5], ['texto-inverso', 'primaria-hover', 4.5], ['primaria', 'primaria-suave', 4.5]);
  lista.push(['borda-campo', 'fundo', 3], ['progresso', 'fundo', 3]);
  for (const acento of ['indigo', 'terracota', 'ameixa', 'oliva']) {
    lista.push([`${acento}-texto`, `${acento}-suave`, 4.5], ['texto-inverso', acento, 4.5], [acento, 'fundo', 3]);
  }
  lista.push(['areia-texto', 'areia-suave', 4.5]);
  for (const estado of ['sucesso', 'aviso', 'perigo', 'informacao']) {
    lista.push([estado, `${estado}-suave`, 4.5], [estado, 'fundo', 4.5], ['texto-inverso', estado, 4.5]);
  }
  for (const calor of ['calor-1', 'calor-2', 'calor-3', 'calor-4', 'calor-5', 'calor-vazio']) lista.push(['texto', calor, 4.5]);
  for (const grifo of ['grifo-amarelo', 'grifo-menta', 'grifo-azul', 'grifo-rosa']) lista.push(['texto-leitura', grifo, 4.5]);
  for (let i = 1; i <= 7; i += 1) lista.push([`grafico-${i}`, 'fundo', 3]);
  return lista;
}

describe('tema escuro', () => {
  it('CASCA-46 o bloco [data-tema="escuro"] redefine cada token de cor de função, e só eles', () => {
    const funcao = [...CORES_CLARO.keys()].filter((nome) => !ehEscala(nome)).sort();
    expect(funcao).toEqual(expect.arrayContaining(['fundo', 'texto', 'primaria', 'areia-suave', 'areia-base', 'areia-texto', 'calor-1', 'grifo-rosa', 'grafico-7']));
    expect([...CORES_ESCURO.keys()].sort()).toEqual(funcao);
  });

  it('CASCA-46 o build gera a variante dark: para [data-tema="escuro"]', async () => {
    const compilador = await compile("@import 'tailwindcss';\n@import './tokens.css';", {
      base: dirname(fileURLToPath(import.meta.url)),
      onDependency: () => {},
    });
    const css = compilador.build(['dark:hidden', 'dark:block', 'bg-fundo']);
    expect(css).toMatch(/\.dark\\:hidden:where\(\[data-tema="escuro"\], \[data-tema="escuro"\] \*\) \{\s*display: none;/);
    expect(css).toMatch(/\.dark\\:block:where\(\[data-tema="escuro"\], \[data-tema="escuro"\] \*\) \{\s*display: block;/);
    // As classes de cor leem a variável, que o bloco escuro troca: a mesma classe serve aos dois temas.
    expect(css).toMatch(/\.bg-fundo \{\s*background-color: var\(--color-fundo\)/);
    expect(css).toMatch(/\[data-tema="escuro"\] \{\s*color-scheme: dark;/);
  });

  it.each(['claro', 'escuro'] as const)('CASCA-47 no tema %s todo par da lista fica no contraste mínimo', (tema) => {
    const abaixo = pares()
      .map(([frente, fundo, minimo]) => ({ par: `${frente} sobre ${fundo}`, valor: contraste(corResolvida(frente, tema), corResolvida(fundo, tema)), minimo }))
      .filter(({ valor, minimo }) => valor < minimo)
      .map(({ par, valor, minimo }) => `${par}: ${valor.toFixed(2)} < ${minimo}`);
    expect(pares()).toHaveLength(68);
    expect(abaixo).toEqual([]);
  });
});
