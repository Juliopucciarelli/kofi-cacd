import { obterPrisma, semear } from '@kofi/db';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { criarApostilas } from '../../../../teste/conteudos';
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

  it('CONTEUDO-16 mostra a tabela das apostilas do concurso com código, título, trilha, status, duração e versão, e "Nenhuma apostila neste concurso." sem nenhuma', async () => {
    const { cookie } = await entrarComo('admin', 'admin-lista-pagina@kofi.test');
    const vazio = await criarConcursoTeste('PAG16V');
    const aberta = await abrirPaginaDeImportacao(PaginaConteudos, cookie, { concurso: vazio });
    expect('html' in aberta ? aberta.html : '').toContain('Nenhuma apostila neste concurso.');

    const concurso = await criarConcursoTeste('PAG16');
    await criarApostilas(concurso, [{ codigo: 'DI-1.A-AVANCADO', titulo: 'Diplomacia e Itamaraty', trilha: 'avancado', status: 'rascunho' }]);
    const pagina = await abrirPaginaDeImportacao(PaginaConteudos, cookie, { concurso });
    const html = 'html' in pagina ? pagina.html : '';
    const tabela = /<table aria-label="Apostilas".*?<\/table>/s.exec(html)?.[0] ?? '';
    const celulas = [...tabela.matchAll(/<t[hd][^>]*>(.*?)<\/t[hd]>/g)].map(([, conteudo]) => conteudo?.replace(/<[^>]+>/g, ''));
    expect(celulas).toEqual(['Código', 'Título', 'Trilha', 'Status', 'Duração', 'Versão', 'DI-1.A-AVANCADO', 'Diplomacia e Itamaraty', 'Avançada', 'Rascunho', '90 min', '1']);
    expect(html).toContain('1 apostila, em ordem de código');
  });

  it('CONTEUDO-17 com filtros e busca da URL, a página lista só as que atendem, marca o trecho e mostra os filtros ativos; sem resultado, "Limpar filtros"', async () => {
    const { cookie } = await entrarComo('admin', 'admin-filtros-pagina@kofi.test');
    const concurso = await criarConcursoTeste('PAG17');
    await criarApostilas(concurso, [
      { codigo: 'DI-1.A-INICIANTE', titulo: 'Diplomação', trilha: 'iniciante' },
      { codigo: 'DI-1.A-AVANCADO', titulo: 'Diplomação', trilha: 'avancado' },
    ]);
    const abrir = async (busca: Record<string, string>) => {
      const aberta = await abrirPaginaDeImportacao(PaginaConteudos, cookie, { concurso, ...busca });
      return 'html' in aberta ? aberta.html : '';
    };

    const html = await abrir({ trilha: 'avancado', q: 'diplomacao' });
    expect(html).toContain('DI-1.A-AVANCADO');
    expect(html).not.toContain('DI-1.A-INICIANTE');
    expect(html).toContain('<mark class="rounded-controle bg-aviso-suave text-texto">Diplomação</mark>');
    expect(html).toContain('1 apostila encontrada, em ordem de código');
    expect(html).toContain('aria-label="Remover filtro Trilha: Avançada"');

    const nada = await abrir({ status: 'arquivado', q: 'diplomacao' });
    expect(nada).toContain('Nenhuma apostila com &quot;diplomacao&quot; nos filtros escolhidos.');
    expect(nada).toContain('Limpar filtros');
  });
});
