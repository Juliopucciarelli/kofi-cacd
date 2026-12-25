import { obterPrisma, semear } from '@kofi/db';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { idDoCacd } from '../../../../teste/acesso';
import { abrirPaginaDeImportacao, totalNaPagina } from '../../../../teste/pagina-importacao';
import { criarConcursoTeste } from '../../../../teste/raiox';
import { entrarComo, usarAmbienteWebDeTeste } from '../../../../teste/sessao';
import PaginaQuestoes from './page';

vi.mock('next/headers', () => import('../../../../teste/cabecalhos-falsos'));
vi.mock('next/navigation', async (original) => (await import('../../../../teste/navegacao')).semRoteador(original));

async function htmlDaPagina(cookie: string, busca: Record<string, string> = {}): Promise<string> {
  const pagina = await abrirPaginaDeImportacao(PaginaQuestoes, cookie, busca);
  return 'html' in pagina ? pagina.html : '';
}

beforeAll(async () => {
  await semear(obterPrisma());
  usarAmbienteWebDeTeste();
});

describe('página "Questões"', () => {
  it('IMPQ-01 mostra o título, os concursos com o CACD selecionado, o campo "CSV de questões" e as questões do concurso escolhido por tipo', async () => {
    const { cookie } = await entrarComo('admin', 'admin-questoes@kofi.test');
    const cacd = await idDoCacd();
    const outro = await criarConcursoTeste('IMPQ01');
    const comum = { concurso_id: outro, categoria_origem: 'cacd_oficial', enunciado: 'Enunciado' } as const;
    await obterPrisma().questoes.createMany({
      data: [
        { ...comum, codigo: 'Q1', tipo: 'certo_errado', gabarito: 'C' },
        { ...comum, codigo: 'Q2', tipo: 'certo_errado', gabarito: 'E' },
        { ...comum, codigo: 'Q3', tipo: 'multipla_escolha', gabarito: 'A', alternativas_me: [{ letra: 'A', texto: 'Um' }] },
        {
          ...comum,
          codigo: 'D1',
          tipo: 'discursiva',
          padrao_resposta: 'Resposta modelo',
          disciplina: 'HB',
          tipo_tarefa: 'Dissertação',
          rubrica_analitica_nc: [{ quesito_id: 'Q1' }],
          avaliacao_linguistica_banca: { criterio: 'clareza' },
          cinco_versoes_ancora: [1, 2, 3, 4, 5],
        },
      ],
    });

    const html = await htmlDaPagina(cookie);
    expect(html).toMatch(/<h1[^>]*>Questões<\/h1>/);
    expect(html).toMatch(new RegExp(`<option value="${cacd}" selected="">`));
    expect(html).toContain(`<option value="${outro}">Concurso IMPQ01</option>`);
    expect(html).toContain('CSV de questões');
    expect(html).toMatch(/<input[^>]*type="file"[^>]*accept=".csv,text\/csv"/);

    const htmlOutro = await htmlDaPagina(cookie, { concurso: outro });
    expect(htmlOutro).toMatch(new RegExp(`<option value="${outro}" selected="">`));
    expect([totalNaPagina(htmlOutro, 'Certo/errado'), totalNaPagina(htmlOutro, 'Múltipla escolha'), totalNaPagina(htmlOutro, 'Discursiva')]).toEqual(['2', '1', '1']);
  });

  it('IMPQ-22 aluno volta para /inicio e visitante sem sessão para /admin/entrar', async () => {
    const aluno = await entrarComo('aluno', 'aluno-questoes@kofi.test');
    const destinos = [await abrirPaginaDeImportacao(PaginaQuestoes, aluno.cookie), await abrirPaginaDeImportacao(PaginaQuestoes)];
    expect(destinos).toEqual([{ redirect: '/inicio' }, { redirect: '/admin/entrar' }]);
  });
});
