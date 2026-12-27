import { obterPrisma, semear } from '@kofi/db';
import { beforeAll, describe, expect, it } from 'vitest';
import { contarTabelasDaImportacaoDeApostilas } from '../../../../../teste/conteudos';
import { criarConcursoComSubtopicos } from '../../../../../teste/questoes';
import { postarNaRota } from '../../../../../teste/raiox';
import { entrarComo, usarAmbienteWebDeTeste } from '../../../../../teste/sessao';
import { POST } from './route';

let cookie: string;
let adminId: string;

const criar = (corpo: unknown) => postarNaRota(POST, '/api/v1/admin/conteudos', corpo, cookie);

/** Concurso com o subtópico S1; devolve os ids do concurso e do subtópico. */
async function concursoComS1(sigla: string) {
  const concursoId = await criarConcursoComSubtopicos(sigla, [`${sigla}-S1`]);
  const { id } = await obterPrisma().assuntos.findFirstOrThrow({ where: { concurso_id: concursoId, nivel_arvore: 3 }, select: { id: true } });
  return { concursoId, subtopicoId: id };
}

beforeAll(async () => {
  await semear(obterPrisma());
  usarAmbienteWebDeTeste();
  ({ cookie, usuarioId: adminId } = await entrarComo('admin', 'admin-cria-apostila@kofi.test'));
});

describe('POST /api/v1/admin/conteudos', () => {
  it('CONTEUDO-18 grava a apostila como a importação grava uma nova: código, título da linha "# ", Markdown sem o BOM, duração pelas palavras, publicada, versão 1 e só o vínculo do subtópico', async () => {
    const { concursoId, subtopicoId } = await concursoComS1('CRIA18');
    const corpoMd = `# Diplomacia brasileira  \n\n${'palavra '.repeat(1199)}`;

    const resposta = await criar({ concursoId, subtopicoId, trilha: 'avancado', corpoMd: `\uFEFF${corpoMd}` });
    const corpo = (await resposta.json()) as { id: string };
    expect([resposta.status, corpo]).toEqual([
      200,
      {
        id: expect.any(String),
        concursoId,
        codigo: 'CRIA18-S1-AVANCADO',
        titulo: 'Diplomacia brasileira',
        trilha: 'avancado',
        status: 'publicado',
        duracaoMin: 10,
        versao: 1,
        corpoMd,
        subtopico: { codigo: 'CRIA18-S1', nome: 'CRIA18-S1' },
      },
    ]);
    const vinculos = await obterPrisma().conteudo_assuntos.findMany({ where: { conteudo_id: corpo.id }, select: { assunto_id: true } });
    expect(vinculos).toEqual([{ assunto_id: subtopicoId }]);
  });

  it('CONTEUDO-18 recusa o Markdown com as mensagens de CONTEUDO-05 e CONTEUDO-06 e não grava nada', async () => {
    const { concursoId, subtopicoId } = await concursoComS1('CRIA18R');
    const antes = await contarTabelasDaImportacaoDeApostilas();
    const casos: [string, string, string][] = [
      ['## Sem título de nível 1', 'apostila_sem_titulo', 'Sem título (# ) na primeira linha'],
      ['# Título\n\ntexto \uFFFD quebrado', 'apostila_fora_utf8', 'Arquivo fora do UTF-8'],
      ['# Título\n\ntexto \u0000 nulo', 'apostila_caractere_nulo', 'Caractere nulo no texto'],
    ];
    for (const [corpoMd, codigo, mensagem] of casos) {
      const resposta = await criar({ concursoId, subtopicoId, trilha: 'iniciante', corpoMd });
      expect([resposta.status, await resposta.json()]).toEqual([400, { erro: { codigo, mensagem } }]);
    }
    expect(await contarTabelasDaImportacaoDeApostilas()).toEqual(antes);
  });

  it('CONTEUDO-18 o título de qualquer tamanho é gravado inteiro (Q18)', async () => {
    const { concursoId, subtopicoId } = await concursoComS1('CRIA18L');
    const titulo = 'Título '.repeat(500).trim();
    const resposta = await criar({ concursoId, subtopicoId, trilha: 'iniciante', corpoMd: `# ${titulo}\n` });
    expect([resposta.status, ((await resposta.json()) as { titulo: string }).titulo]).toEqual([200, titulo]);
  });

  it('CONTEUDO-18 com apostila do subtópico na trilha, recusa com 409 e a mensagem; subtópico de outro concurso não é aceito', async () => {
    const { concursoId, subtopicoId } = await concursoComS1('CRIA18J');
    const outro = await concursoComS1('CRIA18O');
    const pedido = { concursoId, subtopicoId, trilha: 'iniciante', corpoMd: '# Primeira\n' };
    expect((await criar(pedido)).status).toBe(200);
    const antes = await contarTabelasDaImportacaoDeApostilas();

    const repetida = await criar({ ...pedido, corpoMd: '# Segunda\n' });
    expect([repetida.status, await repetida.json()]).toEqual([409, { erro: { codigo: 'apostila_ja_existe', mensagem: 'Já existe apostila deste subtópico nesta trilha.' } }]);
    expect((await criar({ ...pedido, subtopicoId: outro.subtopicoId })).status).toBe(404);
    expect(await contarTabelasDaImportacaoDeApostilas()).toEqual(antes);
    // A outra trilha do mesmo subtópico é outra apostila.
    expect((await criar({ ...pedido, trilha: 'avancado' })).status).toBe(200);
  });

  it('CONTEUDO-23 criar grava conteudos.criado em nome do Admin, com o código e sem o Markdown', async () => {
    const { concursoId, subtopicoId } = await concursoComS1('CRIA23');
    const corpoMd = '# Nova apostila\n\nTexto.';
    const { id } = (await (await criar({ concursoId, subtopicoId, trilha: 'iniciante', corpoMd })).json()) as { id: string };

    const registros = await obterPrisma().auditoria.findMany({ where: { entidade_id: id }, select: { acao: true, ator_id: true, entidade: true, antes_json: true, depois_json: true } });
    expect(registros).toEqual([
      {
        acao: 'conteudos.criado',
        ator_id: adminId,
        entidade: 'conteudos',
        antes_json: null,
        depois_json: { codigo: 'CRIA23-S1-INICIANTE', titulo: 'Nova apostila', duracaoMin: 5, status: 'publicado', versao: 1, tamanhoMarkdown: corpoMd.length },
      },
    ]);
  });
});
