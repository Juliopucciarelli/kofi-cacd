import { obterPrisma, semear } from '@kofi/db';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { abrirPaginaDeImportacao, totalNaPagina } from '../../../../teste/pagina-importacao';
import { criarConcursoTeste } from '../../../../teste/raiox';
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
    const cacd = await obterPrisma().concursos.findUniqueOrThrow({ where: { sigla: 'CACD' }, select: { id: true } });
    expect(html).toMatch(new RegExp(`<option value="${cacd.id}" selected="">`));
    expect(html).toContain('Arquivos .md das apostilas');
    expect(html).toMatch(/<input[^>]*type="file"[^>]*accept=".md,text\/markdown"[^>]*multiple=""/);
  });

  it('CONTEUDO-15 mostra a última importação de apostilas do concurso, não a de outro tipo, com o status e as contagens', async () => {
    const { cookie, usuarioId } = await entrarComo('admin', 'admin-ultima-apostilas@kofi.test');
    const concurso = await criarConcursoTeste('CONT15');
    const pagina = async () => {
      const aberta = await abrirPaginaDeImportacao(PaginaConteudos, cookie, { concurso });
      return 'html' in aberta ? aberta.html : '';
    };
    expect(await pagina()).toContain('Nenhuma importação feita para este concurso.');

    const comum = { concurso_id: concurso, admin_id: usuarioId, total_linhas: 5 };
    await obterPrisma().importacoes.createMany({
      data: [
        // A de questões é mais nova, mas a página de conteúdos mostra a de apostilas.
        { ...comum, arquivo_nome: 'questoes.csv', tipo_ativo: 'questoes', status: 'em_andamento', created_at: new Date('2026-12-27T15:00:00Z') },
        { ...comum, arquivo_nome: '5 arquivos .md', tipo_ativo: 'conteudos', status: 'concluida', created_at: new Date('2026-12-27T12:30:00Z'), linhas_inseridas: 3, linhas_atualizadas: 1, linhas_mantidas: 0, linhas_erro: 1 },
      ],
    });
    const html = await pagina();
    expect(html).toContain('Concluída');
    expect(html).toMatch(/Confirmada em 27\/12\/2026 às 09:30/);
    expect(['Criadas', 'Alteradas', 'Mantidas', 'Recusadas'].map((rotulo) => totalNaPagina(html, rotulo))).toEqual(['3', '1', '0', '1']);
  });
});
