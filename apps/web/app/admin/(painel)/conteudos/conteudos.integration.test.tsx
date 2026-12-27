import { obterPrisma, semear } from '@kofi/db';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { idDoCacd } from '../../../../teste/acesso';
import { abrirPaginaDeImportacao } from '../../../../teste/pagina-importacao';
import { entrarComo, usarAmbienteWebDeTeste } from '../../../../teste/sessao';
import PaginaConteudos from './page';

vi.mock('next/headers', () => import('../../../../teste/cabecalhos-falsos'));
vi.mock('next/navigation', async (original) => (await import('../../../../teste/navegacao')).semRoteador(original));

beforeAll(async () => {
  await semear(obterPrisma());
  usarAmbienteWebDeTeste();
});

describe('página "Conteúdos"', () => {
  it('CONTEUDO-01 mostra o título, os concursos com o CACD selecionado e o campo dos .md, que aceita vários arquivos', async () => {
    const { cookie } = await entrarComo('admin', 'admin-conteudos@kofi.test');
    const pagina = await abrirPaginaDeImportacao(PaginaConteudos, cookie);
    const html = 'html' in pagina ? pagina.html : '';
    expect(html).toMatch(/<h1[^>]*>Conteúdos<\/h1>/);
    expect(html).toMatch(new RegExp(`<option value="${await idDoCacd()}" selected="">`));
    expect(html).toContain('Arquivos .md das apostilas');
    expect(html).toMatch(/<input[^>]*type="file"[^>]*accept=".md,text\/markdown"[^>]*multiple=""/);
  });
});
