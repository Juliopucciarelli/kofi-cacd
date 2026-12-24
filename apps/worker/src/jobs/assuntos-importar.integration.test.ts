import { criarImportacao, obterPrisma } from '@kofi/db';
import { beforeEach, describe, expect, it } from 'vitest';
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

async function confirmar(conteudo: string, arquivoNome = 'arvore.csv') {
  return criarImportacao({ concursoId, adminId, arquivoNome, conteudo, totalLinhas: 0 });
}

const importacao = (id: string) => obterPrisma().importacoes.findUniqueOrThrow({ where: { id } });
const assuntos = () => obterPrisma().assuntos.findMany({ where: { concurso_id: concursoId }, orderBy: { ordem_edital: 'asc' } });

beforeEach(async () => {
  const prisma = obterPrisma();
  const sufixo = Math.random().toString(36).slice(2, 8);
  concursoId = (await prisma.concursos.create({ data: { sigla: `JOB${sufixo}`, nome: `Concurso ${sufixo}` } })).id;
  adminId = (await prisma.usuarios.create({ data: { email: `admin-${sufixo}@kofi.test`, nome: 'Admin', papel: 'admin' } })).id;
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

  it('ARVORE-04 o job não grava de novo uma importação que já não está "em andamento"', async () => {
    const id = await confirmar(csv([FRENTE]));
    await importarAssuntos({ importacaoId: id });
    await obterPrisma().assuntos.updateMany({ where: { concurso_id: concursoId }, data: { nome: 'Mudado à mão' } });
    await importarAssuntos({ importacaoId: id });
    expect((await assuntos()).map((assunto) => assunto.nome)).toEqual(['Mudado à mão']);
  });
});
