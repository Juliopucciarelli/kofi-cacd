import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import LayoutRaiz from './layout.tsx';
import PaginaInicial from './page.tsx';

// O next/font/google só existe dentro do compilador do Next: aqui cada fonte devolve o nome que recebeu.
const fontesCarregadas = vi.hoisted(() => [] as string[]);
vi.mock('next/font/google', () => {
  const fonte = (nome: string) => (opcoes: { variable: string }) => {
    fontesCarregadas.push(nome);
    return { className: `classe-${nome}`, variable: `variavel${opcoes.variable}` };
  };
  return { Source_Sans_3: fonte('Source_Sans_3'), Source_Serif_4: fonte('Source_Serif_4') };
});

it('BASE-52 a página raiz sai com <html lang="pt-BR">', () => {
  const html = renderToStaticMarkup(
    <LayoutRaiz>
      <PaginaInicial />
    </LayoutRaiz>,
  );
  expect(html).toMatch(/^<html lang="pt-BR">/);
  expect(html).toContain('<h1>Kofi CACD</h1>');
});

it('CASCA-04 o layout raiz carrega Source Sans 3 e Source Serif 4 e aplica font-sans e text-texto sobre fundo no body', () => {
  const html = renderToStaticMarkup(
    <LayoutRaiz>
      <PaginaInicial />
    </LayoutRaiz>,
  );
  expect(fontesCarregadas).toEqual(['Source_Sans_3', 'Source_Serif_4']);
  const classes = /<body class="([^"]*)"/.exec(html)?.[1]?.split(' ') ?? [];
  expect(classes).toEqual(
    expect.arrayContaining([
      'variavel--fonte-source-sans',
      'variavel--fonte-source-serif',
      'font-sans',
      'text-texto',
      'bg-fundo',
    ]),
  );
});
