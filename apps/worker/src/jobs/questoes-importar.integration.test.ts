import { criarImportacao, obterPrisma } from '@kofi/db';
import { beforeEach, describe, expect, it } from 'vitest';
import { criarConcursoEAdmin } from '../../teste/importacao.ts';
import { importarQuestoes } from './questoes-importar.ts';

const RUBRICA = [{ quesito_id: 'Q1', titulo_quesito: 'Contexto', peso_percentual: 100 }];
const AVALIACAO = { estrutura: 'Introdução, desenvolvimento e conclusão', correcao: { peso: 20 } };
const ANCORAS = [1, 2, 3, 4, 5].map((ancora_id) => ({ ancora_id, texto_resposta_integral: `Âncora ${ancora_id}` }));

let concursoId: string;
let adminId: string;
let sigla: string;
let subtopicoIds: Record<string, string>;

type Linha = Record<string, string>;

/** CSV como o da carga: BOM, tudo entre aspas, CRLF; as colunas são as que as linhas trazem. */
function csv(linhas: Linha[]): string {
  const colunas = [...new Set(linhas.flatMap((linha) => Object.keys(linha)))];
  const campo = (valor: string) => `"${valor.replaceAll('"', '""')}"`;
  return `\uFEFF${[colunas, ...linhas.map((linha) => colunas.map((coluna) => linha[coluna] ?? ''))].map((valores) => valores.map(campo).join(',')).join('\r\n')}\r\n`;
}

const certoErrado = (codigo: string, extra: Linha = {}): Linha => ({
  codigo,
  concurso_sigla: sigla,
  banca_sigla: '',
  assuntos_codigos: 'S1',
  categoria_origem: 'cacd_oficial',
  tipo: 'certo_errado',
  enunciado: `Enunciado ${codigo}`,
  gabarito: 'C',
  classificacao: 'nuclear_direta',
  ...extra,
});

const discursiva = (codigo: string, extra: Linha = {}): Linha =>
  certoErrado(codigo, {
    tipo: 'discursiva',
    gabarito: '',
    padrao_resposta: 'Padrão de resposta\ncom duas linhas',
    disciplina: 'HB',
    tipo_tarefa: 'Dissertação',
    idioma_resposta: '',
    limite_oficial: '60 linhas',
    valor_pontos: '30.5',
    nota_atualizacao_2026: 'Sem mudança',
    rubrica_analitica_nc: JSON.stringify(RUBRICA),
    avaliacao_linguistica_banca: JSON.stringify(AVALIACAO),
    cinco_versoes_ancora: JSON.stringify(ANCORAS),
    ...extra,
  });

async function confirmar(conteudo: string, arquivoNome = 'questoes.csv'): Promise<string> {
  const id = await criarImportacao({ concursoId, adminId, arquivoNome, conteudo, totalLinhas: 0, tipo: 'questoes' });
  if (id === null) throw new Error('já havia uma importação em andamento');
  return id;
}

const importacao = (id: string) => obterPrisma().importacoes.findUniqueOrThrow({ where: { id } });
const questao = (codigo: string) =>
  obterPrisma().questoes.findUniqueOrThrow({ where: { concurso_id_codigo: { concurso_id: concursoId, codigo } }, include: { questao_assuntos: true } });

async function criarSubtopico(codigo: string): Promise<void> {
  const prisma = obterPrisma();
  const item = await prisma.assuntos.findFirstOrThrow({ where: { concurso_id: concursoId, nivel_arvore: 2 } });
  const criado = await prisma.assuntos.create({ data: { concurso_id: concursoId, codigo, nivel_arvore: 3, nome: codigo, pai_id: item.id, faixa_incidencia_ref: 'A' } });
  subtopicoIds[codigo] = criado.id;
}

beforeEach(async () => {
  ({ concursoId, adminId } = await criarConcursoEAdmin('QJOB'));
  sigla = (await obterPrisma().concursos.findUniqueOrThrow({ where: { id: concursoId } })).sigla;
  const prisma = obterPrisma();
  const frente = await prisma.assuntos.create({ data: { concurso_id: concursoId, codigo: 'F', nivel_arvore: 1, nome: 'Frente' } });
  await prisma.assuntos.create({ data: { concurso_id: concursoId, codigo: 'I', nivel_arvore: 2, nome: 'Item', pai_id: frente.id } });
  subtopicoIds = {};
  for (const codigo of ['S1', 'S2', 'S3']) await criarSubtopico(codigo);
});

describe('job questoes.importar', () => {
  it('IMPQ-04 grava as questões da importação "em andamento" em pacotes de 500 e termina "concluída" com criadas, alteradas, mantidas e recusadas', async () => {
    const linhas = Array.from({ length: 501 }, (_, i) => certoErrado(`Q${String(i).padStart(3, '0')}`));
    const primeira = await confirmar(csv(linhas));
    await importarQuestoes({ importacaoId: primeira });
    expect(await importacao(primeira)).toMatchObject({
      status: 'concluida',
      linhas_inseridas: 501,
      linhas_atualizadas: 0,
      linhas_mantidas: 0,
      linhas_erro: 0,
      pacotes_total: 2,
      pacotes_processados: 2,
    });
    expect((await importacao(primeira)).finalizado_em).toBeInstanceOf(Date);
    expect(await obterPrisma().questoes.count({ where: { concurso_id: concursoId } })).toBe(501);
  });

  it('IMPQ-05 guarda cada coluna do arquivo, a banca e o edital do concurso, e os padrões de exclusiva_simulado, anulada e ativo', async () => {
    const prisma = obterPrisma();
    const banca = await prisma.bancas.create({ data: { sigla: `B${sigla}`.slice(0, 40), nome: 'Banca do teste' } });
    const edital = await prisma.editais.create({ data: { concurso_id: concursoId, numero: '2026', titulo: 'Edital 2026' } });
    await importarQuestoes({
      importacaoId: await confirmar(
        csv([
          certoErrado('Q1', {
            banca_sigla: banca.sigla,
            edital_numero: '2026',
            grupo_tronco: 'T1',
            ano: '2024',
            fase: '1ª fase',
            caderno: 'Caderno A',
            questao_fonte: '12',
            numero_item: '3',
            texto_base: '  Texto base\ncom quebra  ',
            referencia_texto_base: 'Fonte',
            comando: 'Julgue o item.',
            enunciado: 'Enunciado com "aspas"',
            imagens_media: 'media_questoes/q1.png',
            gabarito: 'E',
            comentario_legado: 'Legado',
            comentario_cirurgico: 'Cirúrgico',
            ancoragem_obra_ou_norma: 'CF/88',
            dificuldade: '4',
            classificacao: 'aprofundamento',
            nivel: 'avancado',
            status_triagem: 'OK',
            status_vigencia: 'VIGENTE_2026',
            data_avaliacao_vigencia: '2026-03-01',
          }),
          certoErrado('Q2', { exclusiva_simulado: 'sim', anulada: 'sim', ativo: 'não', categoria_origem: 'inedita' }),
          certoErrado('ME1', { tipo: 'multipla_escolha', alternativas_me: 'A) Um\nB) Dois\nC) Três\nD) Quatro', gabarito: 'D' }),
        ]),
      ),
    });
    expect(await questao('Q1')).toMatchObject({
      banca_id: banca.id,
      edital_id: edital.id,
      grupo_tronco: 'T1',
      categoria_origem: 'cacd_oficial',
      ano: 2024,
      fase: '1ª fase',
      caderno: 'Caderno A',
      questao_fonte: '12',
      numero_item: '3',
      tipo: 'certo_errado',
      texto_base: '  Texto base\ncom quebra  ',
      referencia_texto_base: 'Fonte',
      comando: 'Julgue o item.',
      enunciado: 'Enunciado com "aspas"',
      alternativas_me: null,
      imagens_media: 'media_questoes/q1.png',
      gabarito: 'E',
      comentario_legado: 'Legado',
      comentario_cirurgico: 'Cirúrgico',
      ancoragem_obra_ou_norma: 'CF/88',
      dificuldade: 4,
      classificacao: 'aprofundamento',
      nivel: 'avancado',
      exclusiva_simulado: false,
      status_triagem: 'OK',
      status_vigencia: 'VIGENTE_2026',
      data_avaliacao_vigencia: new Date('2026-03-01T00:00:00Z'),
      anulada: false,
      ativo: true,
      versao: 1,
    });
    expect(await questao('Q2')).toMatchObject({ categoria_origem: 'inedita', exclusiva_simulado: true, anulada: true, ativo: false, status_vigencia: null, nivel: null });
    expect(await questao('ME1')).toMatchObject({
      tipo: 'multipla_escolha',
      gabarito: 'D',
      alternativas_me: [
        { letra: 'A', texto: 'Um' },
        { letra: 'B', texto: 'Dois' },
        { letra: 'C', texto: 'Três' },
        { letra: 'D', texto: 'Quatro' },
      ],
    });
  });

  it('IMPQ-07 grava só as linhas válidas e guarda as recusadas no resultado', async () => {
    const id = await confirmar(csv([certoErrado('Q1'), certoErrado('Q2', { gabarito: 'A' }), certoErrado('Q3')]));
    await importarQuestoes({ importacaoId: id });
    expect((await obterPrisma().questoes.findMany({ where: { concurso_id: concursoId }, orderBy: { codigo: 'asc' } })).map(({ codigo }) => codigo)).toEqual(['Q1', 'Q3']);
    expect(await importacao(id)).toMatchObject({
      status: 'concluida',
      linhas_inseridas: 2,
      linhas_erro: 1,
      log_erros_json: [{ linha: 3, coluna: 'gabarito', motivo: 'Gabarito de certo/errado fora de C e E' }],
    });
  });

  it('IMPQ-07 a discursiva com JSON que o jsonb recusa (\\u0000, surrogate sem par) é recusada e as válidas são gravadas', async () => {
    const id = await confirmar(
      csv([
        certoErrado('Q1'),
        discursiva('D1', { rubrica_analitica_nc: '[{"q":"a\\u0000b"}]' }),
        discursiva('D2', { avaliacao_linguistica_banca: '{"a":"\\ud800"}' }),
      ]),
    );
    await importarQuestoes({ importacaoId: id });
    expect((await obterPrisma().questoes.findMany({ where: { concurso_id: concursoId } })).map(({ codigo }) => codigo)).toEqual(['Q1']);
    expect(await importacao(id)).toMatchObject({
      status: 'concluida',
      linhas_inseridas: 1,
      linhas_erro: 2,
      log_erros_json: [
        { linha: 3, coluna: 'rubrica_analitica_nc', motivo: 'Caractere nulo no texto' },
        // o padrão de resposta de D1 tem duas linhas, então D2 começa na linha 5 do arquivo
        { linha: 5, coluna: 'avaliacao_linguistica_banca', motivo: 'JSON inválido' },
      ],
    });
  });

  it('IMPQ-32 grava a questão com questao_fonte de 80 caracteres e caderno e limite_oficial de 255', async () => {
    const id = await confirmar(
      csv([discursiva('D1', { questao_fonte: 'q'.repeat(80), caderno: 'c'.repeat(255), limite_oficial: 'l'.repeat(255) }), certoErrado('Q1', { caderno: 'c'.repeat(255) })]),
    );
    await importarQuestoes({ importacaoId: id });
    expect(await questao('D1')).toMatchObject({ questao_fonte: 'q'.repeat(80), caderno: 'c'.repeat(255), limite_oficial: 'l'.repeat(255) });
    expect(await questao('Q1')).toMatchObject({ caderno: 'c'.repeat(255) });
  });

  it('IMPQ-11 liga a questão aos subtópicos do arquivo, o primeiro como principal, e numa questão existente deixa só os do arquivo', async () => {
    await importarQuestoes({ importacaoId: await confirmar(csv([certoErrado('Q1', { assuntos_codigos: 'S2;S1' })])) });
    const vinculos = async () =>
      (await questao('Q1')).questao_assuntos.map(({ assunto_id, principal }) => ({ assunto_id, principal })).sort((a, b) => Number(b.principal) - Number(a.principal));
    expect(await vinculos()).toEqual([
      { assunto_id: subtopicoIds.S2, principal: true },
      { assunto_id: subtopicoIds.S1, principal: false },
    ]);

    await importarQuestoes({ importacaoId: await confirmar(csv([certoErrado('Q1', { assuntos_codigos: 'S3' })])) });
    expect(await vinculos()).toEqual([{ assunto_id: subtopicoIds.S3, principal: true }]);
  });

  it('IMPQ-21 valida de novo contra o banco do momento em que o job roda e guarda o nome original e o conteúdo exato', async () => {
    const conteudo = csv([certoErrado('Q1', { assuntos_codigos: 'S9' }), certoErrado('Q2')]);
    const id = await confirmar(conteudo, 'Questões CACD 2026 (v2).csv');
    // Entre a confirmação e o job, o subtópico S9 entra no Raio X do concurso.
    await criarSubtopico('S9');
    await importarQuestoes({ importacaoId: id });
    expect(await importacao(id)).toMatchObject({
      status: 'concluida',
      linhas_inseridas: 2,
      linhas_erro: 0,
      arquivo_nome: 'Questões CACD 2026 (v2).csv',
      conteudo,
    });
    expect((await questao('Q1')).questao_assuntos.map(({ assunto_id }) => assunto_id)).toEqual([subtopicoIds.S9]);
  });

  it('IMPQ-27 guarda a discursiva sem gabarito nem alternativas, com as colunas dela, pt-BR no idioma vazio e as JSON com o valor do arquivo', async () => {
    await importarQuestoes({ importacaoId: await confirmar(csv([discursiva('D1'), discursiva('D2', { idioma_resposta: 'fr-FR', valor_pontos: '' })])) });
    const d1 = await questao('D1');
    expect(d1).toMatchObject({
      tipo: 'discursiva',
      gabarito: null,
      alternativas_me: null,
      padrao_resposta: 'Padrão de resposta\ncom duas linhas',
      disciplina: 'HB',
      tipo_tarefa: 'Dissertação',
      idioma_resposta: 'pt-BR',
      limite_oficial: '60 linhas',
      nota_atualizacao_2026: 'Sem mudança',
      rubrica_analitica_nc: RUBRICA,
      avaliacao_linguistica_banca: AVALIACAO,
      cinco_versoes_ancora: ANCORAS,
      versao: 1,
    });
    expect(Number(d1.valor_pontos)).toBe(30.5);
    expect(await questao('D2')).toMatchObject({ idioma_resposta: 'fr-FR', valor_pontos: null });
  });

  it('IMPQ-08 a questão que está no banco e não vem no arquivo fica sem nenhuma alteração, inclusive ativo e os subtópicos', async () => {
    await importarQuestoes({ importacaoId: await confirmar(csv([certoErrado('AUSENTE', { ativo: 'não', assuntos_codigos: 'S1;S2' }), certoErrado('Q1')])) });
    await obterPrisma().questoes.updateMany({ where: { concurso_id: concursoId, codigo: 'AUSENTE' }, data: { updated_at: new Date('2026-01-01T00:00:00Z') } });
    const antes = await questao('AUSENTE');

    const id = await confirmar(csv([certoErrado('Q1', { gabarito: 'E' }), certoErrado('Q2')]));
    await importarQuestoes({ importacaoId: id });
    expect(await importacao(id)).toMatchObject({ status: 'concluida', linhas_inseridas: 1, linhas_atualizadas: 1 });
    expect(await questao('AUSENTE')).toEqual(antes);
  });

  it('IMPQ-09 importar de novo o mesmo arquivo deixa tudo igual, sem tocar nenhuma linha nem o updated_at', async () => {
    await obterPrisma().editais.create({ data: { concurso_id: concursoId, numero: '2026', titulo: 'Edital 2026' } });
    const conteudo = csv([
      certoErrado('CE', {
        edital_numero: '2026',
        assuntos_codigos: 'S3;S1;S2',
        ano: '2024',
        texto_base: 'Texto\r\ncom quebra ',
        dificuldade: '3',
        nivel: 'intermediario',
        data_avaliacao_vigencia: '2026-03-01',
        imagens_media: 'media_questoes/a.png;media_questoes/b.jpeg',
        status_vigencia: 'VIGENTE_2026',
      }),
      certoErrado('ME', { tipo: 'multipla_escolha', alternativas_me: 'A) Um\nB) Dois\nC) Três\nD) Quatro\nE) Cinco', gabarito: 'A', nivel: 'iniciante' }),
      discursiva('D1', { valor_pontos: '100', categoria_origem: 'inedita' }),
      discursiva('D2', { valor_pontos: '', limite_oficial: '', nota_atualizacao_2026: '' }),
    ]);
    await importarQuestoes({ importacaoId: await confirmar(conteudo) });
    const lerTudo = () => obterPrisma().questoes.findMany({ where: { concurso_id: concursoId }, orderBy: { codigo: 'asc' }, include: { questao_assuntos: true } });
    const antes = await lerTudo();

    const segunda = await confirmar(conteudo);
    await importarQuestoes({ importacaoId: segunda });
    expect(await importacao(segunda)).toMatchObject({ status: 'concluida', linhas_inseridas: 0, linhas_atualizadas: 0, linhas_mantidas: 4, linhas_erro: 0, pacotes_total: 0 });
    expect(await lerTudo()).toEqual(antes);
  });

  it('IMPQ-10 o gabarito trocado soma 1 à versao, inclusive quando o tipo muda e a discursiva fica sem gabarito', async () => {
    await importarQuestoes({ importacaoId: await confirmar(csv([certoErrado('TROCA'), certoErrado('VIRA_D'), discursiva('VIRA_CE'), certoErrado('IGUAL_GAB')])) });
    await importarQuestoes({
      importacaoId: await confirmar(
        csv([
          certoErrado('TROCA', { gabarito: 'E' }),
          discursiva('VIRA_D'),
          certoErrado('VIRA_CE', { gabarito: 'E' }),
          certoErrado('IGUAL_GAB', { enunciado: 'Outro enunciado' }),
        ]),
      ),
    });
    expect(await questao('TROCA')).toMatchObject({ gabarito: 'E', versao: 2 });
    expect(await questao('VIRA_D')).toMatchObject({ tipo: 'discursiva', gabarito: null, padrao_resposta: 'Padrão de resposta\ncom duas linhas', versao: 2 });
    expect(await questao('VIRA_CE')).toMatchObject({
      tipo: 'certo_errado',
      gabarito: 'E',
      versao: 2,
      padrao_resposta: null,
      disciplina: null,
      rubrica_analitica_nc: null,
      cinco_versoes_ancora: null,
      valor_pontos: null,
    });
    expect(await questao('IGUAL_GAB')).toMatchObject({ enunciado: 'Outro enunciado', versao: 1 });
  });

  it('IMPQ-24 cada gabarito trocado vai à auditoria em nome do Admin, com o código, o anterior, o novo e a nova versao', async () => {
    await importarQuestoes({ importacaoId: await confirmar(csv([certoErrado('TROCA'), discursiva('VIRA_CE'), certoErrado('MESMO')])) });
    await importarQuestoes({
      importacaoId: await confirmar(csv([certoErrado('TROCA', { gabarito: 'E' }), certoErrado('VIRA_CE', { gabarito: 'C' }), certoErrado('MESMO', { enunciado: 'Mudou' })])),
    });
    const auditoria = await obterPrisma().auditoria.findMany({ where: { acao: 'questoes.gabarito_alterado', ator_id: adminId }, orderBy: { created_at: 'asc' } });
    const ids = { TROCA: (await questao('TROCA')).id, VIRA_CE: (await questao('VIRA_CE')).id };
    expect(auditoria.map((linha) => [linha.entidade, linha.entidade_id, linha.antes_json, linha.depois_json])).toEqual([
      ['questoes', ids.TROCA, { codigo: 'TROCA', gabarito: 'C', versao: 1 }, { codigo: 'TROCA', gabarito: 'E', versao: 2 }],
      ['questoes', ids.VIRA_CE, { codigo: 'VIRA_CE', gabarito: null, versao: 1 }, { codigo: 'VIRA_CE', gabarito: 'C', versao: 2 }],
    ]);
  });

  it('IMPQ-20 duas confirmações ao mesmo tempo criam uma importação só, e com dois jobs dela cada código fica uma única vez no concurso', async () => {
    const conteudo = csv([certoErrado('Q1'), certoErrado('Q2')]);
    const ids = await Promise.all([0, 1].map(() => criarImportacao({ concursoId, adminId, arquivoNome: 'questoes.csv', conteudo, totalLinhas: 2, tipo: 'questoes' })));
    const [criada, ...outras] = ids.filter((id): id is string => id !== null);
    expect(outras).toEqual([]);
    await Promise.all([importarQuestoes({ importacaoId: criada ?? '' }), importarQuestoes({ importacaoId: criada ?? '' })]);
    expect((await obterPrisma().questoes.findMany({ where: { concurso_id: concursoId }, orderBy: { codigo: 'asc' } })).map(({ codigo }) => codigo)).toEqual(['Q1', 'Q2']);
    expect(await obterPrisma().importacoes.count({ where: { concurso_id: concursoId, tipo_ativo: 'questoes' } })).toBe(1);
  });

  it('IMPQ-23 a confirmação e a conclusão ficam na auditoria em nome do Admin, com o concurso, o arquivo e as contagens', async () => {
    const id = await confirmar(csv([certoErrado('Q1'), certoErrado('Q2', { gabarito: 'X' })]), 'questoes.csv');
    await importarQuestoes({ importacaoId: id });
    const auditoria = await obterPrisma().auditoria.findMany({ where: { entidade_id: id }, orderBy: { created_at: 'asc' } });
    expect(auditoria.map((linha) => [linha.acao, linha.ator_id, linha.entidade, linha.depois_json])).toEqual([
      ['questoes.importacao_iniciada', adminId, 'importacoes', { concursoId, arquivoNome: 'questoes.csv', totalLinhas: 0 }],
      ['questoes.importacao_concluida', adminId, 'importacoes', { concursoId, criados: 1, alterados: 0, mantidos: 0, recusados: 1 }],
    ]);
  });

  it('IMPQ-27 a discursiva reimportada com outros valores é atualizada sem mudar a versao', async () => {
    await importarQuestoes({ importacaoId: await confirmar(csv([discursiva('D1')])) });
    const id = await confirmar(csv([discursiva('D1', { padrao_resposta: 'Novo padrão', valor_pontos: '40' })]));
    await importarQuestoes({ importacaoId: id });
    expect(await importacao(id)).toMatchObject({ linhas_atualizadas: 1 });
    const d1 = await questao('D1');
    expect([d1.padrao_resposta, Number(d1.valor_pontos), d1.versao]).toEqual(['Novo padrão', 40, 1]);
  });
});
