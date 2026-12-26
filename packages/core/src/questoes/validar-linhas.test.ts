import { describe, expect, it } from 'vitest';
import type { LinhaCsv } from '../importacao/ler-csv.js';
import { analisarCsvQuestoes } from './analisar-csv.js';
import { type QuestaoDaImportacao, type ReferenciasImportacao, validarLinhasQuestoes } from './validar-linhas.js';

const referencias: ReferenciasImportacao = {
  siglaConcurso: 'CACD',
  subtopicos: new Set(['S1', 'S2', 'S3']),
  bancas: new Map([['CEBRASPE', 'id-banca']]),
  editais: new Map([['2026', 'id-edital']]),
};

const ALTERNATIVAS = 'A) Um\nB) Dois\nC) Três\nD) Quatro';
const RUBRICA = JSON.stringify([{ quesito_id: 'Q1', peso_percentual: 100 }]);
const AVALIACAO = JSON.stringify({ criterio: 'clareza' });
const ANCORAS = JSON.stringify([1, 2, 3, 4, 5].map((ancora_id) => ({ ancora_id, texto_resposta_integral: `Âncora ${ancora_id}` })));

type Valores = Record<string, string>;

const certoErrado = (codigo: string, extra: Valores = {}): Valores => ({
  codigo,
  concurso_sigla: 'CACD',
  banca_sigla: 'CEBRASPE',
  assuntos_codigos: 'S1',
  categoria_origem: 'cacd_oficial',
  tipo: 'certo_errado',
  enunciado: `Enunciado ${codigo}`,
  gabarito: 'C',
  classificacao: 'nuclear_direta',
  ...extra,
});
const multipla = (codigo: string, extra: Valores = {}): Valores => certoErrado(codigo, { tipo: 'multipla_escolha', alternativas_me: ALTERNATIVAS, gabarito: 'B', ...extra });
const discursiva = (codigo: string, extra: Valores = {}): Valores =>
  certoErrado(codigo, {
    tipo: 'discursiva',
    gabarito: '',
    padrao_resposta: 'Padrão de resposta',
    disciplina: 'HB',
    tipo_tarefa: 'Dissertação',
    rubrica_analitica_nc: RUBRICA,
    avaliacao_linguistica_banca: AVALIACAO,
    cinco_versoes_ancora: ANCORAS,
    ...extra,
  });

const linhas = (...todas: Valores[]): LinhaCsv[] => todas.map((valores, i) => ({ numero: i + 2, valores }));
const validar = (...todas: Valores[]) => validarLinhasQuestoes(linhas(...todas), referencias);
/** A recusa da única linha: coluna e motivo. */
const recusa = (valores: Valores) => {
  const [recusada] = validar(valores).recusadas;
  return recusada ? [recusada.coluna, recusada.motivo] : null;
};
const coluna = (valores: Valores) => recusa(valores)?.[0] ?? null;

describe('validarLinhasQuestoes', () => {
  it('IMPQ-06 grava intermediario e vazio sem nível, iniciante e avancado como vieram', () => {
    const { validas } = validar(
      certoErrado('Q1', { nivel: 'intermediario' }),
      certoErrado('Q2', { nivel: '' }),
      certoErrado('Q3', { nivel: 'iniciante' }),
      certoErrado('Q4', { nivel: 'avancado' }),
    );
    expect(validas.map(({ nivel }) => nivel)).toEqual([null, null, 'iniciante', 'avancado']);
  });

  it.each<[string, Valores, string]>([
    ['código vazio', certoErrado(''), 'codigo'],
    ['código com mais de 80 caracteres', certoErrado('Q'.repeat(81)), 'codigo'],
    ['sigla de outro concurso', certoErrado('Q1', { concurso_sigla: 'OUTRO' }), 'concurso_sigla'],
    ['banca que não existe', certoErrado('Q1', { banca_sigla: 'NENHUMA' }), 'banca_sigla'],
    ['edital que não é do concurso', certoErrado('Q1', { edital_numero: '1999' }), 'edital_numero'],
    ['sem subtópico', certoErrado('Q1', { assuntos_codigos: '' }), 'assuntos_codigos'],
    ['subtópico repetido', certoErrado('Q1', { assuntos_codigos: 'S1;S1' }), 'assuntos_codigos'],
    ['código que não é subtópico do concurso', certoErrado('Q1', { assuntos_codigos: 'S1;FRENTE' }), 'assuntos_codigos'],
    ['origem fora da lista', certoErrado('Q1', { categoria_origem: 'outra' }), 'categoria_origem'],
    ['tipo fora da lista', certoErrado('Q1', { tipo: 'aberta' }), 'tipo'],
    ['enunciado vazio', certoErrado('Q1', { enunciado: '  ' }), 'enunciado'],
    ['classificação fora da lista', certoErrado('Q1', { classificacao: 'outra' }), 'classificacao'],
    ['nível fora da lista', certoErrado('Q1', { nivel: 'mestre' }), 'nivel'],
    ['dificuldade 0', certoErrado('Q1', { dificuldade: '0' }), 'dificuldade'],
    ['dificuldade 6', certoErrado('Q1', { dificuldade: '6' }), 'dificuldade'],
    ['data fora de AAAA-MM-DD', certoErrado('Q1', { data_avaliacao_vigencia: '25/12/2026' }), 'data_avaliacao_vigencia'],
    ['data que não existe', certoErrado('Q1', { data_avaliacao_vigencia: '2026-02-30' }), 'data_avaliacao_vigencia'],
    ['exclusiva_simulado fora de sim e não', certoErrado('Q1', { exclusiva_simulado: 'talvez' }), 'exclusiva_simulado'],
    ['anulada fora de sim e não', certoErrado('Q1', { anulada: 'true' }), 'anulada'],
    ['ativo fora de sim e não', certoErrado('Q1', { ativo: 'nao' }), 'ativo'],
    ['grupo_tronco com mais de 80', certoErrado('Q1', { grupo_tronco: 'g'.repeat(81) }), 'grupo_tronco'],
    ['fase com mais de 80', certoErrado('Q1', { fase: 'f'.repeat(81) }), 'fase'],
    ['caderno com mais de 255', certoErrado('Q1', { caderno: 'c'.repeat(256) }), 'caderno'],
    ['questao_fonte com mais de 80', certoErrado('Q1', { questao_fonte: 'q'.repeat(81) }), 'questao_fonte'],
    ['numero_item com mais de 24', certoErrado('Q1', { numero_item: 'n'.repeat(25) }), 'numero_item'],
    ['status_triagem com mais de 64', certoErrado('Q1', { status_triagem: 's'.repeat(65) }), 'status_triagem'],
    ['status_vigencia com mais de 64', certoErrado('Q1', { status_vigencia: 's'.repeat(65) }), 'status_vigencia'],
  ])('IMPQ-12 recusa a linha com %s, na coluna certa', (_caso, valores, colunaEsperada) => {
    expect(coluna(valores)).toBe(colunaEsperada);
  });

  it('IMPQ-12 recusa o código repetido no arquivo e aceita a primeira vez', () => {
    const { validas, recusadas } = validar(certoErrado('Q1'), certoErrado('Q1'));
    expect(validas.map(({ codigo }) => codigo)).toEqual(['Q1']);
    expect(recusadas).toEqual([{ linha: 3, coluna: 'codigo', motivo: 'Código repetido no arquivo (linha 2)' }]);
  });

  it('IMPQ-12 recusa o caractere nulo em qualquer coluna com o motivo "Caractere nulo no texto"', () => {
    expect(recusa(certoErrado('Q1', { comentario_legado: 'antes\u0000depois' }))).toEqual(['comentario_legado', 'Caractere nulo no texto']);
    expect(recusa(discursiva('D1', { padrao_resposta: 'a\u0000b' }))).toEqual(['padrao_resposta', 'Caractere nulo no texto']);
  });

  it('IMPQ-12 aceita os limites e os vazios das colunas opcionais', () => {
    const { validas, recusadas } = validar(
      certoErrado('Q'.repeat(80), {
        edital_numero: '2026',
        assuntos_codigos: 'S2;S1;S3',
        dificuldade: '5',
        data_avaliacao_vigencia: '2026-12-24',
        exclusiva_simulado: 'sim',
        anulada: 'não',
        ativo: '',
        grupo_tronco: 'g'.repeat(80),
        caderno: 'c'.repeat(160),
      }),
    );
    expect(recusadas).toEqual([]);
    expect(validas[0]).toMatchObject({
      edital_numero: '2026',
      assuntos_codigos: ['S2', 'S1', 'S3'],
      dificuldade: 5,
      exclusiva_simulado: true,
      anulada: false,
      ativo: true,
      fase: null,
      ano: null,
    });
  });

  it.each<[string, Valores, string]>([
    ['múltipla escolha sem alternativas', multipla('Q1', { alternativas_me: '' }), 'alternativas_me'],
    ['alternativa fora do formato "A) "', multipla('Q1', { alternativas_me: 'A. Um\nB. Dois\nC. Três\nD. Quatro' }), 'alternativas_me'],
    ['3 alternativas', multipla('Q1', { alternativas_me: 'A) Um\nB) Dois\nC) Três' }), 'alternativas_me'],
    ['6 alternativas', multipla('Q1', { alternativas_me: `${ALTERNATIVAS}\nE) Cinco\nF) Seis` }), 'alternativas_me'],
    ['letras fora da sequência', multipla('Q1', { alternativas_me: 'A) Um\nC) Dois\nD) Três\nE) Quatro' }), 'alternativas_me'],
    ['gabarito que não é uma das letras', multipla('Q1', { gabarito: 'E' }), 'gabarito'],
    ['múltipla escolha sem gabarito', multipla('Q1', { gabarito: '' }), 'gabarito'],
    ['certo/errado com alternativas', certoErrado('Q1', { alternativas_me: ALTERNATIVAS }), 'alternativas_me'],
    ['certo/errado com gabarito A', certoErrado('Q1', { gabarito: 'A' }), 'gabarito'],
    ['certo/errado sem gabarito', certoErrado('Q1', { gabarito: '' }), 'gabarito'],
  ])('IMPQ-13 recusa %s', (_caso, valores, colunaEsperada) => {
    expect(coluna(valores)).toBe(colunaEsperada);
  });

  it('IMPQ-13 grava as alternativas como lista de letra e texto, na ordem do arquivo, ignorando linhas vazias', () => {
    const { validas } = validar(multipla('Q1', { alternativas_me: 'A) Um\r\n\r\nB) Dois\nC) Três\nD) Quatro\nE) Cinco', gabarito: 'E' }), certoErrado('Q2', { gabarito: 'E' }));
    expect(validas.map(({ alternativas_me, gabarito }) => ({ alternativas_me, gabarito }))).toEqual([
      {
        alternativas_me: [
          { letra: 'A', texto: 'Um' },
          { letra: 'B', texto: 'Dois' },
          { letra: 'C', texto: 'Três' },
          { letra: 'D', texto: 'Quatro' },
          { letra: 'E', texto: 'Cinco' },
        ],
        gabarito: 'E',
      },
      { alternativas_me: null, gabarito: 'E' },
    ]);
  });

  it('IMPQ-14 recusa o caminho de imagem fora de media_questoes/<arquivo>.png, .jpg ou .jpeg', () => {
    for (const caminho of ['imagens/q1.png', 'media_questoes/q1.gif', 'media_questoes/sub/q1.png', 'media_questoes/q1.png,media_questoes/q2.png']) {
      expect(recusa(certoErrado('Q1', { imagens_media: caminho }))).toEqual(['imagens_media', 'Caminho de imagem inválido']);
    }
    const { validas } = validar(certoErrado('Q1', { imagens_media: 'media_questoes/q1.png;media_questoes/q1b.jpg;media_questoes/q1c.jpeg' }));
    expect(validas[0]?.imagens_media).toBe('media_questoes/q1.png;media_questoes/q1b.jpg;media_questoes/q1c.jpeg');
  });

  it('IMPQ-25 recusa o ano fora de 1900 a 2100 com o motivo "Valor fora de 1900 a 2100"', () => {
    for (const ano of ['1899', '2101', '20x6', '0']) {
      expect(recusa(certoErrado('Q1', { ano }))).toEqual(['ano', 'Valor fora de 1900 a 2100']);
    }
    expect(validar(certoErrado('Q1', { ano: '1900' }), certoErrado('Q2', { ano: '2100' })).validas.map(({ ano }) => ano)).toEqual([1900, 2100]);
  });

  it.each<[string, Valores, string]>([
    ['com gabarito', discursiva('D1', { gabarito: 'C' }), 'gabarito'],
    ['com alternativas', discursiva('D1', { alternativas_me: ALTERNATIVAS }), 'alternativas_me'],
    ['sem padrão de resposta', discursiva('D1', { padrao_resposta: '' }), 'padrao_resposta'],
    ['sem disciplina', discursiva('D1', { disciplina: '' }), 'disciplina'],
    ['sem tipo de tarefa', discursiva('D1', { tipo_tarefa: '' }), 'tipo_tarefa'],
    ['rubrica vazia', discursiva('D1', { rubrica_analitica_nc: '' }), 'rubrica_analitica_nc'],
    ['rubrica lista vazia', discursiva('D1', { rubrica_analitica_nc: '[]' }), 'rubrica_analitica_nc'],
    ['rubrica objeto', discursiva('D1', { rubrica_analitica_nc: '{"a":1}' }), 'rubrica_analitica_nc'],
    ['avaliação lista', discursiva('D1', { avaliacao_linguistica_banca: '[1]' }), 'avaliacao_linguistica_banca'],
    ['avaliação nula', discursiva('D1', { avaliacao_linguistica_banca: 'null' }), 'avaliacao_linguistica_banca'],
    ['âncoras com 4 itens', discursiva('D1', { cinco_versoes_ancora: '[1,2,3,4]' }), 'cinco_versoes_ancora'],
    ['âncoras objeto', discursiva('D1', { cinco_versoes_ancora: '{"a":1}' }), 'cinco_versoes_ancora'],
    ['disciplina com mais de 64', discursiva('D1', { disciplina: 'd'.repeat(65) }), 'disciplina'],
    ['tipo de tarefa com mais de 80', discursiva('D1', { tipo_tarefa: 't'.repeat(81) }), 'tipo_tarefa'],
    ['idioma com mais de 24', discursiva('D1', { idioma_resposta: 'i'.repeat(25) }), 'idioma_resposta'],
    ['limite oficial com mais de 255', discursiva('D1', { limite_oficial: 'l'.repeat(256) }), 'limite_oficial'],
  ])('IMPQ-28 recusa a discursiva %s', (_caso, valores, colunaEsperada) => {
    expect(coluna(valores)).toBe(colunaEsperada);
  });

  it('IMPQ-28 recusa o JSON inválido com o motivo fixo, sem trecho do texto', () => {
    expect(recusa(discursiva('D1', { rubrica_analitica_nc: '[{"segredo": ' }))).toEqual(['rubrica_analitica_nc', 'JSON inválido']);
  });

  it('IMPQ-12 recusa o escape \\u0000 dentro do JSON da discursiva com o motivo "Caractere nulo no texto"', () => {
    expect(recusa(discursiva('D1', { rubrica_analitica_nc: '[{"q":"a\\u0000b"}]' }))).toEqual(['rubrica_analitica_nc', 'Caractere nulo no texto']);
    expect(recusa(discursiva('D1', { avaliacao_linguistica_banca: '{"a\\u0000":"b"}' }))).toEqual(['avaliacao_linguistica_banca', 'Caractere nulo no texto']);
  });

  it('IMPQ-28 recusa como JSON inválido o surrogate sem par, que o jsonb não aceita', () => {
    expect(recusa(discursiva('D1', { avaliacao_linguistica_banca: '{"a":"\\ud800"}' }))).toEqual(['avaliacao_linguistica_banca', 'JSON inválido']);
    expect(recusa(discursiva('D1', { cinco_versoes_ancora: '["\\udc00",2,3,4,5]' }))).toEqual(['cinco_versoes_ancora', 'JSON inválido']);
    expect(validar(discursiva('D1', { cinco_versoes_ancora: '["\\ud83d\\ude00",2,3,4,5]' })).recusadas).toEqual([]);
  });

  it('IMPQ-32 aceita 80 caracteres em questao_fonte e 255 em caderno e em limite_oficial', () => {
    const { validas, recusadas } = validar(discursiva('D1', { questao_fonte: 'q'.repeat(80), caderno: 'c'.repeat(255), limite_oficial: 'l'.repeat(255) }));
    expect(recusadas).toEqual([]);
    expect(validas[0]).toMatchObject({ questao_fonte: 'q'.repeat(80), caderno: 'c'.repeat(255), limite_oficial: 'l'.repeat(255) });
  });

  it('IMPQ-28 recusa valor_pontos fora de 0 a 999,99 com ponto e até 2 casas', () => {
    for (const valor_pontos of ['1000', '-1', '10,5', '10.555', 'cem']) {
      expect(recusa(discursiva('D1', { valor_pontos }))).toEqual(['valor_pontos', 'Número de 0 a 999.99 com até 2 casas']);
    }
    const { validas } = validar(discursiva('D1', { valor_pontos: '0' }), discursiva('D2', { valor_pontos: '999.99' }), discursiva('D3'));
    expect(validas.map(({ valor_pontos }) => valor_pontos)).toEqual([0, 999.99, null]);
  });

  it('IMPQ-28 aceita a discursiva completa, sem gabarito, com idioma pt-BR quando vazio e as JSON lidas', () => {
    const { validas, recusadas } = validar(discursiva('D1', { idioma_resposta: '', valor_pontos: '30.5' }), discursiva('D2', { idioma_resposta: 'fr-FR' }));
    expect(recusadas).toEqual([]);
    expect(validas[0]).toMatchObject({
      tipo: 'discursiva',
      gabarito: null,
      alternativas_me: null,
      padrao_resposta: 'Padrão de resposta',
      idioma_resposta: 'pt-BR',
      valor_pontos: 30.5,
      rubrica_analitica_nc: JSON.parse(RUBRICA),
      avaliacao_linguistica_banca: JSON.parse(AVALIACAO),
      cinco_versoes_ancora: JSON.parse(ANCORAS),
    });
    expect(validas[1]?.idioma_resposta).toBe('fr-FR');
  });

  it.each([
    'padrao_resposta',
    'disciplina',
    'tipo_tarefa',
    'idioma_resposta',
    'limite_oficial',
    'valor_pontos',
    'nota_atualizacao_2026',
    'rubrica_analitica_nc',
    'avaliacao_linguistica_banca',
    'cinco_versoes_ancora',
  ])('IMPQ-29 recusa a objetiva com %s preenchida, com o motivo "Coluna só de discursiva"', (colunaDaDiscursiva) => {
    expect(recusa(certoErrado('Q1', { [colunaDaDiscursiva]: '10' }))).toEqual([colunaDaDiscursiva, 'Coluna só de discursiva']);
    expect(recusa(multipla('Q2', { [colunaDaDiscursiva]: '10' }))).toEqual([colunaDaDiscursiva, 'Coluna só de discursiva']);
  });

  it('IMPQ-29 grava a objetiva com todas as colunas da discursiva nulas', () => {
    const [questao] = validar(certoErrado('Q1')).validas;
    expect(questao).toMatchObject({
      padrao_resposta: null,
      disciplina: null,
      tipo_tarefa: null,
      idioma_resposta: null,
      limite_oficial: null,
      valor_pontos: null,
      nota_atualizacao_2026: null,
      rubrica_analitica_nc: null,
      avaliacao_linguistica_banca: null,
      cinco_versoes_ancora: null,
    });
  });
});

describe('analisarCsvQuestoes', () => {
  it('IMPQ-02 conta novas, alteradas, iguais, ausentes, gabaritos trocados, válidas por tipo e por origem e lista as recusadas', () => {
    const noBanco = validar(certoErrado('IGUAL'), certoErrado('MUDA'), certoErrado('TROCA'), certoErrado('FORA'), discursiva('VIRA')).validas;
    const existentes: QuestaoDaImportacao[] = noBanco;
    const analise = analisarCsvQuestoes(
      linhas(
        certoErrado('IGUAL'),
        certoErrado('MUDA', { enunciado: 'Outro enunciado' }),
        certoErrado('TROCA', { gabarito: 'E' }),
        multipla('VIRA', { categoria_origem: 'inedita' }),
        discursiva('NOVA', { categoria_origem: 'mesma_banca' }),
        certoErrado('RUIM', { tipo: 'aberta' }),
      ),
      existentes,
      referencias,
    );
    expect({ ...analise, novas: analise.novas.map(({ codigo }) => codigo), alteradas: analise.alteradas.map(({ codigo }) => codigo) }).toEqual({
      novas: ['NOVA'],
      alteradas: ['MUDA', 'TROCA', 'VIRA'],
      iguais: 1,
      ausentes: 1,
      gabaritosTrocados: [
        { codigo: 'TROCA', anterior: 'C', novo: 'E' },
        { codigo: 'VIRA', anterior: null, novo: 'B' },
      ],
      porTipo: { certo_errado: 3, multipla_escolha: 1, discursiva: 1 },
      porOrigem: { cacd_oficial: 3, mesma_banca: 1, inedita: 1 },
      recusadas: [{ linha: 7, coluna: 'tipo', motivo: 'Tipo fora de certo_errado, multipla_escolha, discursiva' }],
    });
  });
});
