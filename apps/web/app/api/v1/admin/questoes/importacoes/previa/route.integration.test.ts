import { obterPrisma, semear } from '@kofi/db';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { contarTabelasDaImportacaoDeQuestoes, csvQuestoes, questaoCertoErrado } from '../../../../../../../teste/questoes';
import { criarConcursoTeste, postarNaRota } from '../../../../../../../teste/raiox';
import { entrarComo, usarAmbienteWebDeTeste } from '../../../../../../../teste/sessao';
import { POST } from './route';

const contexto = { cookieAdmin: '', concursoId: '' };

/** Status e corpo da prévia pedida com o CSV dado, no concurso e com o cookie dados (nulo: sem sessão). */
async function previa(conteudo: string, { concurso = contexto.concursoId, cookie = contexto.cookieAdmin as string | null } = {}) {
  const resposta = await postarNaRota(POST, '/api/v1/admin/questoes/importacoes/previa', { concursoId: concurso, arquivoNome: 'questoes.csv', conteudo }, cookie);
  return { status: resposta.status, corpo: (await resposta.json()) as unknown };
}

beforeAll(async () => {
  await semear(obterPrisma());
  usarAmbienteWebDeTeste();
  contexto.cookieAdmin = (await entrarComo('admin', 'admin-previa-questoes@kofi.test')).cookie;
  contexto.concursoId = await criarConcursoTeste('PREVIAQ');
});

beforeEach(() => {
  usarAmbienteWebDeTeste();
});

describe('POST /api/v1/admin/questoes/importacoes/previa', () => {
  it('IMPQ-22 sem sessão responde 401 e com sessão de aluno responde 403, sem ler nem gravar nada', async () => {
    const aluno = await entrarComo('aluno', 'aluno-previa-questoes@kofi.test');
    const antes = await contarTabelasDaImportacaoDeQuestoes();
    const csv = csvQuestoes([questaoCertoErrado('Q1')]);

    expect(await previa(csv, { cookie: null })).toMatchObject({ status: 401, corpo: { erro: { codigo: 'nao_autenticado' } } });
    expect(await previa(csv, { cookie: aluno.cookie })).toMatchObject({ status: 403, corpo: { erro: { codigo: 'sem_permissao' } } });
    expect(await contarTabelasDaImportacaoDeQuestoes()).toEqual(antes);
  });

  it('IMPQ-03 a prévia de um Admin devolve o resumo e não grava nada em questoes, questao_assuntos, importacoes ou auditoria', async () => {
    const outro = await criarConcursoTeste('PREVIAQ03');
    await obterPrisma().questoes.create({
      data: { concurso_id: outro, codigo: 'Q1', categoria_origem: 'cacd_oficial', tipo: 'certo_errado', enunciado: 'Já no banco', gabarito: 'C' },
    });
    const antes = await contarTabelasDaImportacaoDeQuestoes();

    const csv = csvQuestoes([questaoCertoErrado('Q1'), questaoCertoErrado('Q2'), questaoCertoErrado('Q3')]);
    expect(await previa(csv, { concurso: outro })).toMatchObject({ status: 200, corpo: { tipo: 'previa', novas: 2 } });
    expect(await contarTabelasDaImportacaoDeQuestoes()).toEqual(antes);
  });

  it('IMPQ-15 recusa o arquivo inteiro com o motivo e não grava nada', async () => {
    const antes = await contarTabelasDaImportacaoDeQuestoes();
    expect((await previa('\uFEFF"codigo","enunciado"\r\n"Q1","Texto"\r\n')).corpo).toEqual({
      tipo: 'recusado',
      motivo: 'Faltam colunas no cabeçalho: concurso_sigla, banca_sigla, assuntos_codigos, categoria_origem, tipo, gabarito, classificacao.',
    });

    // Acima de 25 MB o corpo ainda passa pela rota e o arquivo é recusado.
    const grande = csvQuestoes([{ ...questaoCertoErrado('Q1'), enunciado: 'x'.repeat(26 * 1024 * 1024) }]);
    expect(await previa(grande)).toEqual({ status: 200, corpo: { tipo: 'recusado', motivo: 'O arquivo passa de 25 MB.' } });
    expect(await contarTabelasDaImportacaoDeQuestoes()).toEqual(antes);
  });
});
