import { formatarDataHora } from '@kofi/core';
import { obterPrisma, semear } from '@kofi/db';
import { beforeAll, describe, expect, it } from 'vitest';
import { criarAdminTeste } from '../../../../teste/fabricas';
import PaginaAuditoria from './page';

const BASE = Date.parse('2026-11-01T12:00:00Z');

async function renderizar(busca: Record<string, string> = {}): Promise<string> {
  const { renderToStaticMarkup } = await import('react-dom/server');
  return renderToStaticMarkup(await PaginaAuditoria({ searchParams: Promise.resolve(busca) }));
}

/** O texto da 1ª coluna (data e hora) de cada linha do corpo da tabela. */
function datasDasLinhas(html: string): string[] {
  const corpo = /<tbody>([\s\S]*)<\/tbody>/.exec(html)?.[1] ?? '';
  return [...corpo.matchAll(/<tr[^>]*><td[^>]*>([^<]*)<\/td>/g)].map((achado) => achado[1] ?? '');
}

beforeAll(async () => {
  await semear(obterPrisma());
});

describe('página "Auditoria"', () => {
  it('ADMAUTH-45 sem nenhuma linha mostra "Nenhuma ação registrada ainda."', async () => {
    const html = await renderizar();
    expect(html).toContain('Nenhuma ação registrada ainda.');
    expect(html).not.toContain('Paginação');
  });

  it('ADMAUTH-43 lista da mais nova para a mais antiga, 50 por página, com data em Brasília, quem fez, ação e alvo', async () => {
    const { usuarioId: atorId } = await criarAdminTeste({ email: 'ator43@kofi.test', senha: 'senha-forte-do-ator-43' });
    await obterPrisma().usuarios.update({ where: { id: atorId }, data: { nome: 'Ator Quarenta' } });
    // 51 linhas, um minuto de distância entre elas; a mais antiga é do sistema.
    await obterPrisma().auditoria.createMany({
      data: Array.from({ length: 51 }, (_, i) => ({
        ator_id: i === 0 ? null : atorId,
        acao: i === 0 ? 'admin.criado_por_ambiente' : 'admin.desativado',
        entidade: 'usuarios',
        entidade_id: atorId,
        depois_json: { email: `alvo${i}@kofi.test`, ativo: false },
        created_at: new Date(BASE + i * 60_000),
      })),
    });
    const esperadas = Array.from({ length: 51 }, (_, i) => formatarDataHora(new Date(BASE + (50 - i) * 60_000)));

    const pagina1 = await renderizar();
    expect(datasDasLinhas(pagina1)).toEqual(esperadas.slice(0, 50));
    expect(pagina1).toContain('Ator Quarenta');
    expect(pagina1).toContain('ator43@kofi.test');
    expect(pagina1).toContain('>Administrador desativado</td>');
    expect(pagina1).toContain('>alvo50@kofi.test</td>');
    expect(pagina1).toContain('Página 1 de 2');
    expect(pagina1).toContain('href="/admin/auditoria?pagina=2"');

    const pagina2 = await renderizar({ pagina: '2' });
    expect(datasDasLinhas(pagina2)).toEqual(esperadas.slice(50));
    expect(pagina2).toContain('>Sistema</td>');
    expect(pagina2).toContain('>Administrador criado pela variável de ambiente</td>');
    expect(pagina2).toContain('href="/admin/auditoria?pagina=1"');

    // Página inválida volta à 1ª; além da última, mostra a última.
    expect(datasDasLinhas(await renderizar({ pagina: 'abc' }))).toEqual(esperadas.slice(0, 50));
    expect(datasDasLinhas(await renderizar({ pagina: '99' }))).toEqual(esperadas.slice(50));
  });

  it('CONTEUDO-23 mostra as ações das apostilas com os rótulos, o Admin e o código da apostila como alvo', async () => {
    const { usuarioId: atorId } = await criarAdminTeste({ email: 'ator23@kofi.test', senha: 'senha-forte-do-ator-23' });
    const comum = { ator_id: atorId, entidade_id: atorId, created_at: new Date(BASE + 3_600_000) };
    await obterPrisma().auditoria.createMany({
      data: [
        { ...comum, acao: 'conteudos.importacao_iniciada', entidade: 'importacoes', depois_json: { arquivoNome: '3 arquivos .md' } },
        { ...comum, acao: 'conteudos.importacao_concluida', entidade: 'importacoes', depois_json: { criados: 1 } },
        { ...comum, acao: 'conteudos.importacao_falhou', entidade: 'importacoes' },
        { ...comum, acao: 'conteudos.criado', entidade: 'conteudos', depois_json: { codigo: 'DI-1.A-INICIANTE' } },
        { ...comum, acao: 'conteudos.editado', entidade: 'conteudos', antes_json: { codigo: 'DI-1.A-INICIANTE' }, depois_json: { codigo: 'DI-1.A-INICIANTE' } },
        { ...comum, acao: 'conteudos.excluido', entidade: 'conteudos', antes_json: { codigo: 'DI-1.A-AVANCADO' } },
      ],
    });

    const html = await renderizar();
    for (const rotulo of ['Importação de apostilas iniciada', 'Importação de apostilas concluída', 'Importação de apostilas falhou', 'Apostila criada', 'Apostila editada', 'Apostila excluída']) {
      expect(html).toContain(`>${rotulo}</td>`);
    }
    expect(html).toContain('ator23@kofi.test');
    expect(html).toContain('>DI-1.A-INICIANTE</td>');
    expect(html).toContain('>DI-1.A-AVANCADO</td>');
  });
});
