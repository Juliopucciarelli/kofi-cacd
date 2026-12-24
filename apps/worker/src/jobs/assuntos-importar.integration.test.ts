import { criarImportacao, obterPrisma } from '@kofi/db';
import { beforeEach, describe, expect, it } from 'vitest';
import { criarConcursoEAdmin } from '../../teste/importacao.ts';
import { importarAssuntos } from './assuntos-importar.ts';

const CABECALHO = [
  'codigo',
  'pai_codigo',
  'nivel_arvore',
  'ordem',
  'nome',
  'codigo_edital_literal',
  'escopo_fase',
  'incidencia_2003_2018',
  'incidencia_2024_2026',
  'incidencia_discursivas',
  'incidencia_propria_tps',
  'incidencia_indice_peso_total',
  'faixa_incidencia_ref',
  'alvo_acerto',
  'min_respostas',
  'janela',
  'descritor_analitico',
  'fronteira_entra',
  'fronteira_exclui',
  'bibliografia_primaria_md',
];

/** CSV como o da carga: BOM, tudo entre aspas, CRLF. */
function csv(linhas: string[][]): string {
  return `\uFEFF${[CABECALHO, ...linhas].map((valores) => valores.map((valor) => `"${valor.replaceAll('"', '""')}"`).join(',')).join('\r\n')}\r\n`;
}

const FRENTE = ['FRENTE_HB', '', '1', '1', 'História do Brasil', 'HB', '1a_fase_tps', '10', '3', '1', '12', '20', '', '', '', '', '', '', '', ''];
const ITEM = ['ED_HB_1', 'FRENTE_HB', '2', '1', 'Colônia', 'HB 1', '1a_e_2a_fase', '4', '1', '0', '5', '6', '', '', '', '', '', '', '', ''];
const SUBTOPICO = [
  'HB1-1.A', 'ED_HB_1', '3', '1', 'Economia "do açúcar"', 'HB 1.1', '1a_fase_tps', '2', '1', '0', '3', '4', 'B', '90', '12', '25',
  'Ciclo do açúcar', 'Engenhos', 'Mineração', '**Fausto**, cap. 2',
];

let concursoId: string;
let adminId: string;

async function confirmar(conteudo: string, arquivoNome = 'arvore.csv'): Promise<string> {
  const id = await criarImportacao({ concursoId, adminId, arquivoNome, conteudo, totalLinhas: 0 });
  if (id === null) throw new Error('já havia uma importação em andamento');
  return id;
}

const importacao = (id: string) => obterPrisma().importacoes.findUniqueOrThrow({ where: { id } });
const assuntos = () => obterPrisma().assuntos.findMany({ where: { concurso_id: concursoId }, orderBy: { ordem_edital: 'asc' } });

beforeEach(async () => {
  ({ concursoId, adminId } = await criarConcursoEAdmin('JOB'));
});

describe('job assuntos.importar', () => {
  it('ARVORE-04 grava os assuntos da importação "em andamento" e termina "concluída" com criados, alterados, mantidos e recusados', async () => {
    const primeira = await confirmar(csv([FRENTE, ITEM, SUBTOPICO]));
    await importarAssuntos({ importacaoId: primeira });
    expect(await importacao(primeira)).toMatchObject({
      status: 'concluida',
      linhas_inseridas: 3,
      linhas_atualizadas: 0,
      linhas_mantidas: 0,
      linhas_erro: 0,
      pacotes_total: 3,
      pacotes_processados: 3,
    });
    expect((await importacao(primeira)).finalizado_em).toBeInstanceOf(Date);

    const segunda = await confirmar(csv([FRENTE, [...ITEM.slice(0, 4), 'Colônia (1500-1822)', ...ITEM.slice(5)], SUBTOPICO]));
    await importarAssuntos({ importacaoId: segunda });
    expect(await importacao(segunda)).toMatchObject({ status: 'concluida', linhas_inseridas: 0, linhas_atualizadas: 1, linhas_mantidas: 2, linhas_erro: 0, pacotes_total: 1 });
    expect((await assuntos()).map((assunto) => assunto.nome)).toEqual(['História do Brasil', 'Colônia (1500-1822)', 'Economia "do açúcar"']);
  });

  it('ARVORE-05 guarda cada coluna do arquivo, o pai pelo código e a posição da linha em ordem_edital', async () => {
    await importarAssuntos({ importacaoId: await confirmar(csv([FRENTE, ITEM, SUBTOPICO])) });
    const [frente, item, subtopico] = await assuntos();
    expect(item?.pai_id).toBe(frente?.id);
    expect(subtopico?.pai_id).toBe(item?.id);
    expect(subtopico).toMatchObject({
      codigo: 'HB1-1.A',
      nivel_arvore: 3,
      ordem: 1,
      ordem_edital: 3,
      nome: 'Economia "do açúcar"',
      codigo_edital_literal: 'HB 1.1',
      escopo_fase: 'a_fase_tps',
      incidencia_2003_2018: 2,
      incidencia_2024_2026: 1,
      incidencia_discursivas: 0,
      faixa_incidencia_ref: 'B',
      alvo_acerto: 90,
      min_respostas: 12,
      janela: 25,
      descritor_analitico: 'Ciclo do açúcar',
      fronteira_entra: 'Engenhos',
      fronteira_exclui: 'Mineração',
      bibliografia_primaria_md: '**Fausto**, cap. 2',
    });
    expect([Number(subtopico?.incidencia_propria), Number(subtopico?.incidencia_indice_peso_total)]).toEqual([3, 4]);
    expect(item?.escopo_fase).toBe('a_e_2a_fase');
  });

  it('ARVORE-06 grava 95, 10 e 20 quando alvo_acerto, min_respostas e janela vêm vazios', async () => {
    await importarAssuntos({ importacaoId: await confirmar(csv([FRENTE])) });
    const [frente] = await assuntos();
    expect([frente?.alvo_acerto, frente?.min_respostas, frente?.janela]).toEqual([95, 10, 20]);
  });

  it('ARVORE-07 grava só as linhas válidas e guarda as recusadas no resultado', async () => {
    const semFaixa = [...SUBTOPICO.slice(0, 12), '', ...SUBTOPICO.slice(13)];
    const id = await confirmar(csv([FRENTE, ITEM, semFaixa]));
    await importarAssuntos({ importacaoId: id });
    expect((await assuntos()).map((assunto) => assunto.codigo)).toEqual(['FRENTE_HB', 'ED_HB_1']);
    expect(await importacao(id)).toMatchObject({
      status: 'concluida',
      linhas_inseridas: 2,
      linhas_erro: 1,
      log_erros_json: [{ linha: 4, coluna: 'faixa_incidencia_ref', motivo: 'Subtópico sem faixa de incidência A, B, C ou D' }],
    });
  });

  it('ARVORE-28 valida de novo contra o banco do momento em que o job roda', async () => {
    const id = await confirmar(csv([FRENTE, ITEM]));
    // Entre a confirmação e o job, o código do item aparece no banco como frente.
    await obterPrisma().assuntos.create({ data: { concurso_id: concursoId, codigo: 'ED_HB_1', nivel_arvore: 1, nome: 'Criado depois da prévia' } });
    await importarAssuntos({ importacaoId: id });
    expect(await importacao(id)).toMatchObject({
      status: 'concluida',
      linhas_inseridas: 1,
      linhas_erro: 1,
      log_erros_json: [{ linha: 3, coluna: 'nivel_arvore', motivo: 'O nível de um assunto existente não muda pela importação' }],
    });
  });

  it('ARVORE-29 a importação concluída guarda o nome original e o conteúdo exato do arquivo confirmado', async () => {
    const conteudo = csv([FRENTE, ITEM, SUBTOPICO]);
    const id = await confirmar(conteudo, 'Árvore CACD 2026 (v2).csv');
    await importarAssuntos({ importacaoId: id });
    expect(await importacao(id)).toMatchObject({ status: 'concluida', arquivo_nome: 'Árvore CACD 2026 (v2).csv', conteudo });
  });

  it('ARVORE-08 o assunto que está no banco e não vem no arquivo fica sem nenhuma alteração, inclusive ativo', async () => {
    const ausente = await obterPrisma().assuntos.create({
      data: { concurso_id: concursoId, codigo: 'FRENTE_ANTIGA', nivel_arvore: 1, nome: 'Frente antiga', ativo: false, updated_at: new Date('2026-01-01T00:00:00Z') },
    });
    await importarAssuntos({ importacaoId: await confirmar(csv([FRENTE, ITEM, SUBTOPICO])) });
    expect(await obterPrisma().assuntos.findUniqueOrThrow({ where: { id: ausente.id } })).toEqual(ausente);
  });

  it('ARVORE-09 importar de novo o mesmo arquivo deixa tudo igual, sem tocar nenhuma linha nem o updated_at', async () => {
    const conteudo = csv([FRENTE, ITEM, SUBTOPICO]);
    await importarAssuntos({ importacaoId: await confirmar(conteudo) });
    const antes = await assuntos();
    const segunda = await confirmar(conteudo);
    await importarAssuntos({ importacaoId: segunda });
    expect(await importacao(segunda)).toMatchObject({ status: 'concluida', linhas_inseridas: 0, linhas_atualizadas: 0, linhas_mantidas: 3, linhas_erro: 0, pacotes_total: 0 });
    expect(await assuntos()).toEqual(antes);
  });

  it('ARVORE-18 a vw_atlas mostra a faixa gravada de cada subtópico ativo que não é da 2ª fase exclusiva', async () => {
    const segundaFase = ['HB1-1.B', 'ED_HB_1', '3', '2', 'Só na 2ª fase', '', '2a_fase_exclusiva', '0', '0', '5', '0', '0', 'D', '', '', '', '', '', '', ''];
    const outraFaixa = ['HB1-1.C', 'ED_HB_1', '3', '3', 'Outro subtópico', '', '1a_e_2a_fase', '0', '4', '0', '1', '1', 'A', '', '', '', '', '', '', ''];
    await importarAssuntos({ importacaoId: await confirmar(csv([FRENTE, ITEM, SUBTOPICO, segundaFase, outraFaixa])) });
    const atlas = await obterPrisma().$queryRaw<{ codigo: string; faixa_incidencia: string }[]>`
      SELECT codigo, faixa_incidencia FROM vw_atlas WHERE concurso_id = ${concursoId}::uuid ORDER BY codigo`;
    expect(atlas).toEqual([
      { codigo: 'HB1-1.A', faixa_incidencia: 'B' },
      { codigo: 'HB1-1.C', faixa_incidencia: 'A' },
    ]);
  });

  it('ARVORE-21 o job atualiza a vw_atlas ao concluir, de novo numa segunda carga e na retentativa de uma importação já concluída', async () => {
    const lerFaixa = async () =>
      (await obterPrisma().$queryRaw<{ faixa: string }[]>`SELECT faixa_incidencia AS faixa FROM vw_atlas WHERE concurso_id = ${concursoId}::uuid`).map((linha) => linha.faixa);
    const primeira = await confirmar(csv([FRENTE, ITEM, SUBTOPICO]));
    await importarAssuntos({ importacaoId: primeira });
    expect(await lerFaixa()).toEqual(['B']);

    // A view já populada é recalculada com CONCURRENTLY.
    await importarAssuntos({ importacaoId: await confirmar(csv([FRENTE, ITEM, [...SUBTOPICO.slice(0, 12), 'C', ...SUBTOPICO.slice(13)]])) });
    expect(await lerFaixa()).toEqual(['C']);

    // Commit feito e o recálculo perdido: a retentativa da importação concluída só refaz o Atlas.
    await obterPrisma().assuntos.updateMany({ where: { concurso_id: concursoId, nivel_arvore: 3 }, data: { faixa_incidencia_ref: 'D' } });
    await importarAssuntos({ importacaoId: primeira });
    expect(await lerFaixa()).toEqual(['D']);
  });

  it('ARVORE-23 a confirmação e a conclusão ficam na auditoria em nome do Admin, com o concurso e as contagens', async () => {
    const id = await confirmar(csv([FRENTE, ITEM, [...SUBTOPICO.slice(0, 12), '', ...SUBTOPICO.slice(13)]]), 'arvore.csv');
    await importarAssuntos({ importacaoId: id });
    const auditoria = await obterPrisma().auditoria.findMany({ where: { entidade_id: id }, orderBy: { created_at: 'asc' } });
    expect(auditoria.map((linha) => [linha.acao, linha.ator_id, linha.entidade, linha.depois_json])).toEqual([
      ['assuntos.importacao_iniciada', adminId, 'importacoes', { concursoId, arquivoNome: 'arvore.csv', totalLinhas: 0 }],
      ['assuntos.importacao_concluida', adminId, 'importacoes', { concursoId, criados: 2, alterados: 0, mantidos: 0, recusados: 1 }],
    ]);
  });

  it('ARVORE-20 duas confirmações ao mesmo tempo criam uma importação só, e cada código fica uma única vez no concurso', async () => {
    const conteudo = csv([FRENTE, ITEM, SUBTOPICO]);
    const ids = await Promise.all([0, 1].map(() => criarImportacao({ concursoId, adminId, arquivoNome: 'arvore.csv', conteudo, totalLinhas: 3 })));
    const criadas = ids.filter((id): id is string => id !== null);
    expect(criadas).toHaveLength(1);
    expect(await obterPrisma().importacoes.count({ where: { concurso_id: concursoId } })).toBe(1);

    await Promise.all([importarAssuntos({ importacaoId: criadas[0] ?? '' }), importarAssuntos({ importacaoId: criadas[0] ?? '' })]);
    const codigos = (await assuntos()).map((assunto) => assunto.codigo);
    expect(codigos).toEqual(['FRENTE_HB', 'ED_HB_1', 'HB1-1.A']);
  });

  it('ARVORE-27 a importação presa "em andamento" há mais de 1 hora fecha como "falhou" e não trava a seguinte', async () => {
    const presa = await confirmar(csv([FRENTE]));
    expect(await criarImportacao({ concursoId, adminId, arquivoNome: 'outra.csv', conteudo: csv([FRENTE]), totalLinhas: 1 })).toBeNull();
    await obterPrisma().importacoes.update({ where: { id: presa }, data: { created_at: new Date(Date.now() - 61 * 60 * 1000) } });
    const nova = await confirmar(csv([FRENTE]));
    expect((await importacao(presa)).status).toBe('falhou');
    expect((await importacao(nova)).status).toBe('em_andamento');
    expect((await obterPrisma().auditoria.findMany({ where: { entidade_id: presa } })).map((linha) => linha.acao)).toContain('assuntos.importacao_falhou');
  });

  it('ARVORE-31 os valores no limite de cada coluna gravam, e a linha acima do limite é recusada sem derrubar a importação', async () => {
    const comValores = (linha: string[], trocas: Record<string, string>) => linha.map((valor, i) => trocas[CABECALHO[i] ?? ''] ?? valor);
    const noLimite = comValores(FRENTE, { ordem: '2147483647', incidencia_propria_tps: '99999999', min_respostas: '32767', janela: '32767' });
    const acima = comValores(FRENTE, { codigo: 'FRENTE_ACIMA', janela: '40000' });
    const id = await confirmar(csv([noLimite, acima]));
    await importarAssuntos({ importacaoId: id });

    expect(await importacao(id)).toMatchObject({ status: 'concluida', linhas_inseridas: 1, linhas_erro: 1 });
    const [gravado] = await assuntos();
    expect(gravado).toMatchObject({ codigo: 'FRENTE_HB', ordem: 2_147_483_647, min_respostas: 32_767, janela: 32_767 });
    expect(Number(gravado?.incidencia_propria)).toBe(99_999_999);
    expect((await importacao(id)).log_erros_json).toEqual([{ linha: 3, coluna: 'janela', motivo: 'Valor acima de 32767' }]);
  });

  it('ARVORE-04 o job não grava de novo uma importação que já não está "em andamento"', async () => {
    const id = await confirmar(csv([FRENTE]));
    await importarAssuntos({ importacaoId: id });
    await obterPrisma().assuntos.updateMany({ where: { concurso_id: concursoId }, data: { nome: 'Mudado à mão' } });
    await importarAssuntos({ importacaoId: id });
    expect((await assuntos()).map((assunto) => assunto.nome)).toEqual(['Mudado à mão']);
  });
});
