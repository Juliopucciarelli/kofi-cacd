import { describe, expect, it } from 'vitest';
import { analisarCsvArvore } from './analisar-csv.js';
import type { LinhaCsv } from './ler-csv.js';
import type { AssuntoDaArvore } from './validar-linhas.js';

type Valores = Record<string, string>;

/** Linhas do arquivo a partir da linha 2 (a 1 é o cabeçalho), com escopo e faixa válidos por padrão. */
function arquivo(...linhas: Valores[]): LinhaCsv[] {
  return linhas.map((valores, i) => ({
    numero: i + 2,
    valores: { pai_codigo: '', ordem: '1', escopo_fase: '1a_fase_tps', faixa_incidencia_ref: valores.nivel_arvore === '3' ? 'A' : '', ...valores },
  }));
}

const frente = (codigo: string, extra: Valores = {}): Valores => ({ codigo, nivel_arvore: '1', nome: `Frente ${codigo}`, ...extra });
const item = (codigo: string, pai: string, extra: Valores = {}): Valores => ({ codigo, pai_codigo: pai, nivel_arvore: '2', nome: `Item ${codigo}`, ...extra });
const subtopico = (codigo: string, pai: string, extra: Valores = {}): Valores => ({ codigo, pai_codigo: pai, nivel_arvore: '3', nome: `Subtópico ${codigo}`, ...extra });

/** O assunto do banco com os mesmos valores que a linha gravaria. */
function doBanco(linhas: LinhaCsv[]): AssuntoDaArvore[] {
  return analisarCsvArvore(linhas, []).novos;
}

const recusaDe = (linhas: LinhaCsv[], existentes: AssuntoDaArvore[] = []) => analisarCsvArvore(linhas, existentes).recusadas;

describe('analisarCsvArvore', () => {
  it('ARVORE-02 conta novos, alterados e iguais, lista os ausentes, os subtópicos por faixa e as recusadas com linha, coluna e motivo', () => {
    const noBanco = doBanco(arquivo(frente('F1'), item('F1.1', 'F1'), subtopico('F1.1.1', 'F1.1'), frente('F9')));
    const analise = analisarCsvArvore(
      arquivo(
        frente('F1'),
        item('F1.1', 'F1'),
        subtopico('F1.1.1', 'F1.1', { nome: 'Nome novo' }),
        subtopico('F1.1.2', 'F1.1', { faixa_incidencia_ref: 'C' }),
        subtopico('F1.1.3', 'F1.1', { faixa_incidencia_ref: 'C' }),
        subtopico('F1.1.4', 'F1.1', { faixa_incidencia_ref: '' }),
      ),
      noBanco,
    );
    expect(analise.novos.map((assunto) => assunto.codigo)).toEqual(['F1.1.2', 'F1.1.3']);
    expect(analise.alterados.map((assunto) => assunto.codigo)).toEqual(['F1.1.1']);
    expect(analise.iguais).toBe(2);
    expect(analise.ausentes).toEqual(['F9']);
    expect(analise.paisDeduzidos).toBe(0);
    expect(analise.porFaixa).toEqual([
      { faixa: 'A', rotulo: 'Muito Alta', total: 1 },
      { faixa: 'B', rotulo: 'Alta', total: 0 },
      { faixa: 'C', rotulo: 'Média', total: 2 },
      { faixa: 'D', rotulo: 'Complementar', total: 0 },
    ]);
    expect(analise.recusadas).toEqual([{ linha: 7, coluna: 'faixa_incidencia_ref', motivo: 'Subtópico sem faixa de incidência A, B, C ou D' }]);
  });

  it('ARVORE-08 lista como ausente o código do banco que não vem no arquivo, e não o grava nem o altera', () => {
    const noBanco = doBanco(arquivo(frente('F1'), frente('F2')));
    const analise = analisarCsvArvore(arquivo(frente('F1')), noBanco);
    expect(analise.ausentes).toEqual(['F2']);
    expect([...analise.novos, ...analise.alterados]).toEqual([]);
  });

  it('ARVORE-09 o arquivo igual ao banco sai com todos iguais e nada a gravar', () => {
    const linhas = arquivo(frente('F1'), item('F1.1', 'F1'), subtopico('F1.1.1', 'F1.1'));
    expect(analisarCsvArvore(linhas, doBanco(linhas))).toMatchObject({ novos: [], alterados: [], iguais: 3, ausentes: [], recusadas: [] });
  });

  it('ARVORE-10 liga o item sem pai à frente cujo código do edital, sem espaços, é o prefixo dos filhos, e conta o pai deduzido', () => {
    const analise = analisarCsvArvore(
      arquivo(
        frente('FRENTE_PI1', { codigo_edital_literal: 'PI 1' }),
        item('ED_PI_1', ''),
        subtopico('PI1-1.A', 'ED_PI_1'),
        subtopico('PI1-1.B', 'ED_PI_1'),
        item('ED_PI_2', ''),
        subtopico('PI1-2.A', 'ED_PI_2'),
      ),
      [],
    );
    expect(analise.recusadas).toEqual([]);
    expect(analise.paisDeduzidos).toBe(2);
    expect(analise.novos.filter((assunto) => assunto.nivel_arvore === 2).map((assunto) => assunto.pai_codigo)).toEqual(['FRENTE_PI1', 'FRENTE_PI1']);
  });

  it('ARVORE-10 deduz o pai também por uma frente que já está no banco', () => {
    const noBanco = doBanco(arquivo(frente('FRENTE_ECON1', { codigo_edital_literal: 'ECON 1' })));
    const analise = analisarCsvArvore(arquivo(item('ED_ECON_1', ''), subtopico('ECON1-1.A', 'ED_ECON_1')), noBanco);
    expect(analise.paisDeduzidos).toBe(1);
    expect(analise.novos[0]?.pai_codigo).toBe('FRENTE_ECON1');
  });

  it('ARVORE-11 recusa com "Pai não informado" o item sem pai sem filhos, com prefixos diferentes ou sem frente correspondente', () => {
    const linhas = arquivo(
      frente('FRENTE_PI1', { codigo_edital_literal: 'PI 1' }),
      frente('FRENTE_PI2', { codigo_edital_literal: 'PI 2' }),
      item('SEM_FILHOS', ''),
      item('MISTO', ''),
      subtopico('PI1-1.A', 'MISTO'),
      subtopico('PI2-1.A', 'MISTO'),
      item('SEM_FRENTE', ''),
      subtopico('XX9-1.A', 'SEM_FRENTE'),
    );
    const recusadas = recusaDe(linhas);
    expect(recusadas.filter((recusa) => recusa.motivo === 'Pai não informado')).toEqual([
      { linha: 4, coluna: 'pai_codigo', motivo: 'Pai não informado' },
      { linha: 5, coluna: 'pai_codigo', motivo: 'Pai não informado' },
      { linha: 8, coluna: 'pai_codigo', motivo: 'Pai não informado' },
    ]);
  });

  it.each([
    ['codigo vazio', item('', 'F1'), 'codigo'],
    ['codigo com mais de 64 caracteres', item('X'.repeat(65), 'F1'), 'codigo'],
    ['nome vazio', item('F1.2', 'F1', { nome: '' }), 'nome'],
    ['nome com mais de 1000 caracteres', item('F1.2', 'F1', { nome: 'n'.repeat(1001) }), 'nome'],
    ['nivel_arvore fora de 1 a 3', item('F1.2', 'F1', { nivel_arvore: '4' }), 'nivel_arvore'],
    ['nivel_arvore que não é número', item('F1.2', 'F1', { nivel_arvore: 'dois' }), 'nivel_arvore'],
    ['pai_codigo que não existe no arquivo nem no banco', item('F1.2', 'NAO_EXISTE'), 'pai_codigo'],
    ['pai de nível errado', subtopico('F1.1.9', 'F1'), 'pai_codigo'],
    ['nível 1 com pai', frente('F2', { pai_codigo: 'F1' }), 'pai_codigo'],
    ['escopo_fase fora da lista', item('F1.2', 'F1', { escopo_fase: '3a_fase' }), 'escopo_fase'],
    ['incidência negativa', item('F1.2', 'F1', { incidencia_2024_2026: '-1' }), 'incidencia_2024_2026'],
    ['incidência decimal', item('F1.2', 'F1', { incidencia_propria_tps: '1.5' }), 'incidencia_propria_tps'],
    ['alvo_acerto acima de 100', item('F1.2', 'F1', { alvo_acerto: '101' }), 'alvo_acerto'],
    ['alvo_acerto zero', item('F1.2', 'F1', { alvo_acerto: '0' }), 'alvo_acerto'],
  ])('ARVORE-12 recusa a linha com %s, dizendo a coluna', (_caso, linha, coluna) => {
    const recusadas = recusaDe(arquivo(frente('F1'), item('F1.1', 'F1'), linha));
    expect(recusadas).toHaveLength(1);
    expect(recusadas[0]).toMatchObject({ linha: 4, coluna });
    expect(recusadas[0]?.motivo).not.toBe('');
  });

  it.each([
    ['janela', '32768', 32_767],
    ['min_respostas', '40000', 32_767],
    ['ordem', '2147483648', 2_147_483_647],
    ['incidencia_2003_2018', '2147483648', 2_147_483_647],
    ['incidencia_propria_tps', '100000000', 99_999_999],
    ['incidencia_indice_peso_total', '100000000', 99_999_999],
  ] as const)('ARVORE-31 recusa a linha com %s acima do que a coluna guarda, e aceita o próprio limite', (coluna, valor, maximo) => {
    const acima = analisarCsvArvore(arquivo(frente('F1'), frente('F2', { [coluna]: valor })), []);
    expect(acima.novos.map((assunto) => assunto.codigo)).toEqual(['F1']);
    expect(acima.recusadas).toEqual([{ linha: 3, coluna, motivo: `Valor acima de ${maximo}` }]);
    expect(recusaDe(arquivo(frente('F1', { [coluna]: String(maximo) })))).toEqual([]);
  });

  it('ARVORE-12 recusa o código repetido no arquivo e aceita a primeira vez que ele aparece', () => {
    const analise = analisarCsvArvore(arquivo(frente('F1'), frente('F1', { nome: 'Outra' })), []);
    expect(analise.novos.map((assunto) => assunto.nome)).toEqual(['Frente F1']);
    expect(analise.recusadas).toEqual([{ linha: 3, coluna: 'codigo', motivo: 'Código repetido no arquivo (linha 2)' }]);
  });

  it('ARVORE-12 aceita o pai que está só no banco do concurso e os valores vazios com os padrões', () => {
    const noBanco = doBanco(arquivo(frente('F1'), item('F1.1', 'F1')));
    const analise = analisarCsvArvore(arquivo(subtopico('F1.1.1', 'F1.1', { alvo_acerto: '', min_respostas: '', janela: '' })), noBanco);
    expect(analise.recusadas).toEqual([]);
    expect(analise.novos[0]).toMatchObject({ pai_codigo: 'F1.1', alvo_acerto: 95, min_respostas: 10, janela: 20 });
  });

  it.each([['vazia', ''], ['fora de A a D', 'E'], ['com o nome em vez da letra', 'Alta']])('ARVORE-13 recusa o subtópico com faixa %s', (_caso, faixa) => {
    expect(recusaDe(arquivo(frente('F1'), item('F1.1', 'F1'), subtopico('F1.1.1', 'F1.1', { faixa_incidencia_ref: faixa })))).toEqual([
      { linha: 4, coluna: 'faixa_incidencia_ref', motivo: 'Subtópico sem faixa de incidência A, B, C ou D' },
    ]);
  });

  it('ARVORE-14 recusa em cascata os filhos e netos de uma linha recusada, com a linha do pai', () => {
    const analise = analisarCsvArvore(arquivo(frente('F1', { nome: '' }), item('F1.1', 'F1'), subtopico('F1.1.1', 'F1.1'), frente('F2')), []);
    expect(analise.recusadas).toEqual([
      { linha: 2, coluna: 'nome', motivo: 'Nome vazio' },
      { linha: 3, coluna: 'pai_codigo', motivo: 'Pai recusado (linha 2)' },
      { linha: 4, coluna: 'pai_codigo', motivo: 'Pai recusado (linha 3)' },
    ]);
    expect(analise.novos.map((assunto) => assunto.codigo)).toEqual(['F2']);
  });

  it('ARVORE-30 recusa a linha que muda o nível de um código que já existe no concurso', () => {
    const noBanco = doBanco(arquivo(frente('F1'), item('F1.1', 'F1')));
    const analise = analisarCsvArvore(arquivo(frente('F1'), frente('F1.1')), noBanco);
    expect(analise.recusadas).toEqual([{ linha: 3, coluna: 'nivel_arvore', motivo: 'O nível de um assunto existente não muda pela importação' }]);
    expect(analise.iguais).toBe(1);
  });
});
