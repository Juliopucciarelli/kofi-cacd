// @vitest-environment jsdom
import { obterPrisma, semear } from '@kofi/db';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { ProvedorDados } from '../../../../cliente/provedor-dados';
import { idDoCacd } from '../../../../teste/acesso';
import { abrirModalDeImportacao } from '../../../../teste/pagina-importacao';
import { criarConcursoTeste } from '../../../../teste/raiox';
import { usarCabecalhos } from '../../../../teste/cabecalhos-falsos';
import { cabecalhosCom, renderizarLayout } from '../../../../teste/paginas';
import { entrarComo, usarAmbienteWebDeTeste } from '../../../../teste/sessao';
import PaginaRaioX from './page';

vi.mock('next/headers', () => import('../../../../teste/cabecalhos-falsos'));
vi.mock('next/navigation', async (original) => (await import('../../../../teste/navegacao')).semRoteador(original));

/** Abre a página com o cookie dado (sem cookie, como visitante), dentro do provedor de dados que o app põe em toda página. */
function abrir(cookie?: string, busca: Record<string, string> = {}) {
  usarCabecalhos(cabecalhosCom(cookie));
  return renderizarLayout(async () => <ProvedorDados>{await PaginaRaioX({ searchParams: Promise.resolve(busca) })}</ProvedorDados>);
}

/** O total mostrado ao lado do rótulo, na lista de totais. */
function total(html: string, rotulo: string): string | undefined {
  return new RegExp(`<dt[^>]*>${rotulo}</dt><dd[^>]*>(\\d+)</dd>`).exec(html)?.[1];
}

beforeAll(async () => {
  await semear(obterPrisma());
  usarAmbienteWebDeTeste();
});

describe('página "Raio X"', () => {
  it('ARVORE-01 mostra os concursos com o CACD selecionado, o campo do CSV e os totais do Raio X do concurso escolhido', async () => {
    const { cookie } = await entrarComo('admin', 'admin-arvore@kofi.test');
    const cacd = await idDoCacd();
    const outro = await criarConcursoTeste('ARVORE01');
    const prisma = obterPrisma();
    const frente = await prisma.assuntos.create({ data: { concurso_id: outro, codigo: 'F1', nivel_arvore: 1, nome: 'Frente' } });
    const item = await prisma.assuntos.create({ data: { concurso_id: outro, pai_id: frente.id, codigo: 'F1.1', nivel_arvore: 2, nome: 'Item' } });
    await prisma.assuntos.createMany({
      data: ['F1.1.1', 'F1.1.2'].map((codigo) => ({ concurso_id: outro, pai_id: item.id, codigo, nivel_arvore: 3, nome: codigo, faixa_incidencia_ref: 'B' })),
    });

    const padrao = await abrir(cookie);
    const html = 'html' in padrao ? padrao.html : '';
    expect(html).toContain('<h1');
    expect(html).toMatch(/<h1[^>]*>Raio X<\/h1>/);
    expect(html).toMatch(new RegExp(`<option value="${cacd}" selected="">`));
    expect(html).toContain(`<option value="${outro}">Concurso ARVORE01</option>`);
    // O importador fica no modal "Importar" (ADMIMP-08).
    const modal = await abrirModalDeImportacao(PaginaRaioX, cookie);
    expect(modal.textContent).toContain('CSV do Raio X');
    expect(modal.querySelector('input[type="file"][accept=".csv,text/csv"]')).not.toBeNull();
    expect([total(html, 'Frentes'), total(html, 'Itens'), total(html, 'Subtópicos')]).toEqual(['0', '0', '0']);

    const escolhido = await abrir(cookie, { concurso: outro });
    const htmlOutro = 'html' in escolhido ? escolhido.html : '';
    expect(htmlOutro).toMatch(new RegExp(`<option value="${outro}" selected="">`));
    expect([total(htmlOutro, 'Frentes'), total(htmlOutro, 'Itens'), total(htmlOutro, 'Subtópicos')]).toEqual(['1', '1', '2']);
  });

  it('ARVORE-26 mostra a última importação do concurso escolhido com status, data, Admin e as contagens quando concluída', async () => {
    const { cookie, usuarioId } = await entrarComo('admin', 'admin-ultima@kofi.test');
    const concurso = await criarConcursoTeste('ARVORE26');
    // O acompanhamento completo fica no modal "Importar" (ADMIMP-08).
    const htmlDoModal = async () => (await abrirModalDeImportacao(PaginaRaioX, cookie, { concurso })).innerHTML;
    expect(await htmlDoModal()).toContain('Nenhuma importação feita para este concurso.');

    const prisma = obterPrisma();
    const comum = { concurso_id: concurso, admin_id: usuarioId, tipo_ativo: 'assuntos', arquivo_nome: 'arvore.csv', total_linhas: 3 };
    await prisma.importacoes.create({ data: { ...comum, status: 'falhou', created_at: new Date('2026-12-01T12:00:00Z') } });
    await prisma.importacoes.create({
      data: { ...comum, status: 'concluida', created_at: new Date('2026-12-02T13:05:00Z'), linhas_inseridas: 4, linhas_atualizadas: 3, linhas_mantidas: 2, linhas_erro: 1 },
    });
    const { nome } = await prisma.usuarios.findUniqueOrThrow({ where: { id: usuarioId }, select: { nome: true } });

    const html = await htmlDoModal();
    expect(html).toContain('Concluída');
    expect(html).not.toContain('Falhou');
    expect(html).toContain(`Confirmada em 02/12/2026 às 10:05 por ${nome}`);
    expect([total(html, 'Criados'), total(html, 'Alterados'), total(html, 'Mantidos'), total(html, 'Recusados')]).toEqual(['4', '3', '2', '1']);
  });

  it('ARVORE-22 aluno volta para /inicio e visitante sem sessão para /admin/entrar', async () => {
    const { cookie } = await entrarComo('aluno', 'aluno-arvore@kofi.test');
    expect(await abrir(cookie)).toEqual({ redirect: '/inicio' });
    expect(await abrir()).toEqual({ redirect: '/admin/entrar' });
  });
});
