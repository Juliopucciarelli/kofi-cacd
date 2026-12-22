import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import LayoutRaiz from './layout.tsx';
import PaginaInicial from './page.tsx';

it('BASE-52 a página raiz sai com <html lang="pt-BR">', () => {
  const html = renderToStaticMarkup(
    <LayoutRaiz>
      <PaginaInicial />
    </LayoutRaiz>,
  );
  expect(html).toMatch(/^<html lang="pt-BR">/);
  expect(html).toContain('<h1>Kofi CACD</h1>');
});
