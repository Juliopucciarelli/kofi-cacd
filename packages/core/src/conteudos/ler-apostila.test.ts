import { describe, expect, it } from 'vitest';
import { duracaoPelasPalavras, lerApostila } from './ler-apostila.js';

describe('lerApostila', () => {
  it('CONTEUDO-05 tira o título da primeira linha "# ", sem o "# " e sem os espaços nas pontas, e o Markdown sem o BOM', () => {
    expect(lerApostila('\uFEFF#   Diplomacia e Estado  \r\n\r\nTexto.')).toEqual({ titulo: 'Diplomacia e Estado', corpoMd: '#   Diplomacia e Estado  \r\n\r\nTexto.', duracaoMin: 5 });
  });

  it('CONTEUDO-09 a duração é palavras ÷ 200, para cima no múltiplo de 5, com mínimo de 5 minutos, contando o título', () => {
    const texto = (palavras: number) => `#${' palavra'.repeat(palavras - 1)}`;
    expect([1, 1000, 1001, 2000, 2001, 4000].map((palavras) => duracaoPelasPalavras(texto(palavras)))).toEqual([5, 5, 10, 10, 15, 20]);
    expect(duracaoPelasPalavras('# Título\n\n\tuma  linha\r\ncom   espaços')).toBe(5);
    expect(lerApostila(`# Título\n${' palavra'.repeat(2000)}`)).toMatchObject({ duracaoMin: 15 });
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
