import { atualizarAtlas, obterPrisma, REFERENCIAS_DE_ASSUNTO, semear } from '@kofi/db';
import { beforeAll, describe, expect, it } from 'vitest';
import { listarAuditoriaDaTela } from '../../../../../../servidor/admins/listar-auditoria';
import { criarApostilas, criarConcursoComFrentes, ligarApostilas } from '../../../../../../teste/conteudos';
import { postarNaRota } from '../../../../../../teste/raiox';
import { entrarComo, usarAmbienteWebDeTeste } from '../../../../../../teste/sessao';
import { POST } from './route';

let cookie: string;
let adminId: string;

const CAMINHO = '/api/v1/admin/raiox/exclusoes';

async function excluir(concursoId: string, ids: string[]) {
  const resposta = await postarNaRota(POST, CAMINHO, { concursoId, ids }, cookie);
  return { status: resposta.status, corpo: await resposta.json() };
}

/** O id do item (nível 2) da frente, que `criarConcursoComFrentes` grava como `<frente>.1`. */
async function idDoItem(concursoId: string, frente: string): Promise<string> {
  const { id } = await obterPrisma().assuntos.findFirstOrThrow({ where: { concurso_id: concursoId, codigo: `${frente}.1` }, select: { id: true } });
  return id;
}

const existentes = async (ids: string[]) => (await obterPrisma().assuntos.findMany({ where: { id: { in: ids } }, select: { codigo: true }, orderBy: { codigo: 'asc' } })).map(({ codigo }) => codigo);

beforeAll(async () => {
  await semear(obterPrisma());
  usarAmbienteWebDeTeste();
  ({ cookie, usuarioId: adminId } = await entrarComo('admin', 'admin-exclui-raiox@kofi.test'));
});

describe('POST /api/v1/admin/raiox/exclusoes', () => {
  it('ARVORE-36 exclui os nós marcados que nada prende, inclusive o item junto com os subtópicos dele, e conta os excluídos', async () => {
    const { concursoId, ids } = await criarConcursoComFrentes('EXC36', { DI: ['DI-1.A', 'DI-1.B'], HB: ['HB-1.A'] });
    const item = await idDoItem(concursoId, 'DI');

    const { status, corpo } = await excluir(concursoId, [item, ids['DI-1.A'] ?? '', ids['DI-1.B'] ?? '']);

    expect([status, corpo]).toEqual([200, { excluidos: 3, recusados: [] }]);
    expect(await existentes(Object.values(ids))).toEqual(['DI', 'HB', 'HB-1.A']);
  });

  it('ARVORE-37 recusa o nó com nó abaixo, o com questão ou apostila e o com outro registro ligado, cada um com o motivo, e não o exclui', async () => {
    const { concursoId, ids } = await criarConcursoComFrentes('EXC37', { DI: ['DI-1.A', 'DI-1.B', 'DI-1.C', 'DI-1.D'] });
    const prisma = obterPrisma();
    await criarApostilas(concursoId, [{ codigo: 'DI-1.A-INICIANTE' }]);
    await ligarApostilas(concursoId, { 'DI-1.A-INICIANTE': ids['DI-1.A'] ?? '' });
    const questao = await prisma.questoes.create({
      data: { concurso_id: concursoId, codigo: 'EXC37-Q1', categoria_origem: 'cacd_oficial', tipo: 'certo_errado', enunciado: 'Enunciado', gabarito: 'C' },
    });
    await prisma.questao_assuntos.create({ data: { questao_id: questao.id, assunto_id: ids['DI-1.B'] ?? '', principal: true } });
    const { usuarioId: aluno } = await entrarComo('aluno', 'aluno-progresso-exc37@kofi.test');
    await prisma.base_conhecimento.create({ data: { usuario_id: aluno, assunto_id: ids['DI-1.C'] ?? '' } });
    const item = await idDoItem(concursoId, 'DI');

    const marcados = [ids.DI ?? '', item, ids['DI-1.A'] ?? '', ids['DI-1.B'] ?? '', ids['DI-1.C'] ?? '', ids['DI-1.D'] ?? ''];
    const { status, corpo } = await excluir(concursoId, marcados);

    expect(status).toBe(200);
    expect(corpo.excluidos).toBe(1);
    expect(Object.fromEntries(corpo.recusados.map(({ codigo, motivo }: { codigo: string; motivo: string }) => [codigo, motivo]))).toEqual({
      'DI-1.A': 'tem_questoes_ou_apostilas',
      'DI-1.B': 'tem_questoes_ou_apostilas',
      'DI-1.C': 'tem_dados',
      'DI.1': 'tem_filhos',
      DI: 'tem_filhos',
    });
    expect(await existentes(marcados)).toEqual(['DI', 'DI-1.A', 'DI-1.B', 'DI-1.C', 'DI.1']);
    expect(await prisma.base_conhecimento.count({ where: { usuario_id: aluno } })).toBe(1);
    expect(await prisma.conteudo_assuntos.count({ where: { assunto_id: ids['DI-1.A'] ?? '' } })).toBe(1);
    expect(await prisma.questao_assuntos.count({ where: { questao_id: questao.id } })).toBe(1);
  });

  it('ARVORE-37 a conferência cobre toda chave estrangeira do banco que aponta para assuntos', async () => {
    const chaves = await obterPrisma().$queryRaw<{ tabela: string; coluna: string }[]>`
      SELECT c.conrelid::regclass::text AS tabela, a.attname AS coluna
        FROM pg_constraint c
        JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = ANY (c.conkey)
       WHERE c.contype = 'f' AND c.confrelid = 'assuntos'::regclass`;
    const conferidas = [...REFERENCIAS_DE_ASSUNTO, { tabela: 'assuntos', coluna: 'pai_id' }];
    const chave = ({ tabela, coluna }: { tabela: string; coluna: string }) => `${tabela}.${coluna}`;
    expect(chaves.map(chave).sort()).toEqual(conferidas.map(chave).sort());
  });

  it('ARVORE-38 com um nó excluído, a vw_atlas já está recalculada quando a resposta chega', async () => {
    const { concursoId, ids } = await criarConcursoComFrentes('EXC38', { DI: ['DI-1.A', 'DI-1.B'] });
    await atualizarAtlas();
    const noAtlas = async () =>
      (await obterPrisma().$queryRaw<{ codigo: string }[]>`SELECT codigo FROM vw_atlas WHERE concurso_id = ${concursoId}::uuid ORDER BY codigo`).map(({ codigo }) => codigo);
    expect(await noAtlas()).toEqual(['DI-1.A', 'DI-1.B']);

    expect((await excluir(concursoId, [ids['DI-1.A'] ?? ''])).corpo).toEqual({ excluidos: 1, recusados: [] });

    expect(await noAtlas()).toEqual(['DI-1.B']);
  });

  it('ARVORE-39 cada nó excluído grava uma linha em nome do Admin com código, nome e nível, e a auditoria mostra "Item do Raio X excluído"', async () => {
    const { concursoId, ids } = await criarConcursoComFrentes('EXC39', { AU: ['AU-1.A'] });
    const item = await idDoItem(concursoId, 'AU');

    await excluir(concursoId, [ids['AU-1.A'] ?? '', item]);

    const linhas = await obterPrisma().auditoria.findMany({
      where: { entidade_id: { in: [ids['AU-1.A'] ?? '', item] } },
      orderBy: [{ created_at: 'asc' }, { id: 'asc' }],
      select: { acao: true, ator_id: true, entidade: true, entidade_id: true, antes_json: true, depois_json: true, created_at: true },
    });
    expect(linhas.map(({ created_at: _data, ...linha }) => linha)).toEqual([
      { acao: 'assuntos.excluido', ator_id: adminId, entidade: 'assuntos', entidade_id: ids['AU-1.A'], antes_json: { codigo: 'AU-1.A', nome: 'Subtópico AU-1.A', nivel: 3 }, depois_json: null },
      { acao: 'assuntos.excluido', ator_id: adminId, entidade: 'assuntos', entidade_id: item, antes_json: { codigo: 'AU.1', nome: 'Item de AU', nivel: 2 }, depois_json: null },
    ]);
    expect(linhas.every(({ created_at }) => created_at instanceof Date)).toBe(true);

    const tela = await listarAuditoriaDaTela(undefined);
    expect(tela.linhas.filter(({ alvo }) => alvo === 'AU-1.A' || alvo === 'AU.1').map(({ acao, alvo }) => [acao, alvo])).toEqual([
      ['Item do Raio X excluído', 'AU.1'],
      ['Item do Raio X excluído', 'AU-1.A'],
    ]);
  });
});
