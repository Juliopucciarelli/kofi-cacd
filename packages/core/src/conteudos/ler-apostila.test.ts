import { describe, expect, it } from 'vitest';
import { lerApostila } from './ler-apostila.js';

describe('lerApostila', () => {
  it('CONTEUDO-05 tira o título da primeira linha "# ", sem o "# " e sem os espaços nas pontas, e o Markdown sem o BOM', () => {
    expect(lerApostila('\uFEFF#   Diplomacia e Estado  \r\n\r\nTexto.')).toEqual({ titulo: 'Diplomacia e Estado', corpoMd: '#   Diplomacia e Estado  \r\n\r\nTexto.' });
  });

  it('CONTEUDO-05 recusa o Markdown cuja primeira linha não é "# " seguido de texto', () => {
    expect(['## Seção', '#Colado', '# ', '', '\n# Título'].map(lerApostila)).toEqual(Array(5).fill({ motivo: 'Sem título (# ) na primeira linha' }));
  });

  it('CONTEUDO-06 recusa o texto fora do UTF-8 antes do caractere nulo e o título com mais de 300 caracteres', () => {
    expect(lerApostila('# Hist\uFFFDria\u0000')).toEqual({ motivo: 'Arquivo fora do UTF-8' });
    expect(lerApostila('# Título\u0000')).toEqual({ motivo: 'Caractere nulo no texto' });
    expect(lerApostila(`# ${'a'.repeat(301)}`)).toEqual({ motivo: 'Título com mais de 300 caracteres' });
  });

  it('CONTEUDO-06 conta o título em caracteres, como a coluna: 300 emojis passam', () => {
    expect(lerApostila(`# ${'📘'.repeat(300)}`)).toMatchObject({ titulo: '📘'.repeat(300) });
  });
});
