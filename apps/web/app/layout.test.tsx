import { SCRIPT_TEMA } from '@kofi/ui';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import LayoutRaiz, { metadata } from './layout.tsx';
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
  // A página raiz é a entrada do aluno (req-001, AUTH-01); o dono autorizou trocar o placeholder.
  expect(html).toMatch(/<h1 [^>]*>Entre na sua conta<\/h1>/);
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

it('CASCA-49 o layout raiz põe o script do tema no <head>, antes do <body>', () => {
  const html = renderToStaticMarkup(
    <LayoutRaiz>
      <PaginaInicial />
    </LayoutRaiz>,
  );
  const cabeca = /<head>([\s\S]*)<\/head>/.exec(html)?.[1] ?? '';
  expect(cabeca).toContain(`<script>${SCRIPT_TEMA}</script>`);
  expect(html.indexOf('<head>')).toBeLessThan(html.indexOf('<body'));
});

// O Next transforma o `metadata` do layout raiz em <link rel="manifest"> e <link rel="apple-touch-icon"> no <head> de toda página.
it('CASCA-43 o layout raiz declara o manifest e o apple-touch-icon de 180px para toda página', () => {
  expect(metadata.manifest).toBe('/manifest.webmanifest');
  expect(metadata.icons).toEqual({ apple: { url: '/icones/180', sizes: '180x180', type: 'image/png' } });
});
