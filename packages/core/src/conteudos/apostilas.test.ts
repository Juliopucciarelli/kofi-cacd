import { describe, expect, it } from 'vitest';
import { analisarApostilas, codigoDaApostila, validarApostilas } from './apostilas.js';

const arquivo = (nome: string, conteudo = '# Título\n\nTexto.') => ({ nome, conteudo });

const REFERENCIAS = {
  subtopicos: new Map([
    ['DI-1.A', 'id-di-1a'],
    ['S1', 'id-s1'],
    ['S2', 'id-s2'],
    ['S3', 'id-s3'],
  ]),
};

const validar = (arquivos: { nome: string; conteudo: string }[]) => validarApostilas(arquivos, REFERENCIAS);

describe('validarApostilas', () => {
  it('CONTEUDO-03 aceita os nomes Apostila_Iniciante_Kofi_<código>.md e Apostila_Canonica_Kofi_<código>.md, com a trilha e o código pelo nome', () => {
    const { validas, recusadas } = validar([arquivo('Apostila_Iniciante_Kofi_DI-1.A.md'), arquivo('Apostila_Canonica_Kofi_DI-1.A.md')]);
    expect(recusadas).toEqual([]);
    expect(validas.map(({ arquivo: nome, codigo, subtopicoCodigo, trilha }) => ({ nome, codigo, subtopicoCodigo, trilha }))).toEqual([
      { nome: 'Apostila_Iniciante_Kofi_DI-1.A.md', codigo: 'DI-1.A-INICIANTE', subtopicoCodigo: 'DI-1.A', trilha: 'iniciante' },
      { nome: 'Apostila_Canonica_Kofi_DI-1.A.md', codigo: 'DI-1.A-AVANCADO', subtopicoCodigo: 'DI-1.A', trilha: 'avancado' },
    ]);
  });

  it('CONTEUDO-03 recusa com "Nome fora do padrão" o nome com outro prefixo, outra trilha, sem código ou com a extensão em maiúsculas', () => {
    const nomes = ['Apostila_Avancada_Kofi_DI-1.A.md', 'apostila_iniciante_kofi_DI-1.A.md', 'Apostila_Iniciante_Kofi_.md', 'Resumo_DI-1.A.md', 'Apostila_Iniciante_Kofi_DI-1.A.MD'];
    const { validas, recusadas } = validar(nomes.map((nome) => arquivo(nome)));
    expect(validas).toEqual([]);
    expect(recusadas).toEqual(nomes.map((nome) => ({ arquivo: nome, motivo: 'Nome fora do padrão' })));
  });

  it('CONTEUDO-03 guarda o Markdown sem o BOM do UTF-8', () => {
    const { validas } = validar([arquivo('Apostila_Iniciante_Kofi_S1.md', '\uFEFF# Título\n\nTexto.')]);
    expect(validas[0]?.corpoMd).toBe('# Título\n\nTexto.');
  });

  it('CONTEUDO-04 recusa o subtópico que não está no Raio X do concurso e liga a apostila aceita ao id do subtópico do nome', () => {
    const { validas, recusadas } = validar([arquivo('Apostila_Iniciante_Kofi_S9.md'), arquivo('Apostila_Canonica_Kofi_S2.md')]);
    expect(recusadas).toEqual([{ arquivo: 'Apostila_Iniciante_Kofi_S9.md', motivo: 'Subtópico que não existe no Raio X do concurso' }]);
    expect(validas.map(({ subtopicoId }) => subtopicoId)).toEqual(['id-s2']);
  });

  it('CONTEUDO-05 recusa o arquivo sem a linha "# " seguida de texto no começo, depois do BOM', () => {
    const casos = [
      arquivo('Apostila_Iniciante_Kofi_S1.md', '## 1. Ficha Cartográfica\n\nTexto.'),
      arquivo('Apostila_Iniciante_Kofi_S2.md', '#Título colado'),
      arquivo('Apostila_Iniciante_Kofi_S3.md', '#   \nTexto.'),
      arquivo('Apostila_Canonica_Kofi_S1.md', '\nTexto.'),
      arquivo('Apostila_Canonica_Kofi_S2.md', ''),
      arquivo('Apostila_Canonica_Kofi_S3.md', 'Texto antes\n# Título'),
    ];
    const { validas, recusadas } = validar(casos);
    expect(validas).toEqual([]);
    expect(recusadas).toEqual(casos.map(({ nome }) => ({ arquivo: nome, motivo: 'Sem título (# ) na primeira linha' })));
    expect(validar([arquivo('Apostila_Iniciante_Kofi_S1.md', '\uFEFF# Título')]).validas).toHaveLength(1);
  });

  it('CONTEUDO-06 recusa o arquivo fora do UTF-8, com o caractere nulo ou com o título acima de 300 caracteres, e aceita o de 300', () => {
    const { recusadas } = validar([
      arquivo('Apostila_Iniciante_Kofi_S1.md', '# Hist\uFFFDria'),
      arquivo('Apostila_Iniciante_Kofi_S2.md', '# Título\n\nTexto\u0000.'),
      arquivo('Apostila_Iniciante_Kofi_S3.md', `# ${'ç'.repeat(301)}`),
    ]);
    expect(recusadas.map(({ motivo }) => motivo)).toEqual(['Arquivo fora do UTF-8', 'Caractere nulo no texto', 'Título com mais de 300 caracteres']);
    expect(validar([arquivo('Apostila_Iniciante_Kofi_S3.md', `# ${'ç'.repeat(300)}`)]).validas).toHaveLength(1);
  });

  it('CONTEUDO-06 recusa com "Arquivo repetido no envio" só o segundo aceito do mesmo subtópico e trilha', () => {
    const { validas, recusadas } = validar([
      arquivo('Apostila_Iniciante_Kofi_S1.md', '# Primeira'),
      arquivo('Apostila_Iniciante_Kofi_S1.md', '# Segunda'),
      arquivo('Apostila_Canonica_Kofi_S1.md', '# Outra trilha'),
    ]);
    expect(validas.map(({ titulo }) => titulo)).toEqual(['Primeira', 'Outra trilha']);
    expect(recusadas).toEqual([{ arquivo: 'Apostila_Iniciante_Kofi_S1.md', motivo: 'Arquivo repetido no envio' }]);
  });

  it('CONTEUDO-06 o primeiro recusado por outro motivo não torna repetido o segundo, que é aceito (Q17)', () => {
    const { validas, recusadas } = validar([arquivo('Apostila_Iniciante_Kofi_S1.md', 'Sem título'), arquivo('Apostila_Iniciante_Kofi_S1.md', '# Válida')]);
    expect(recusadas).toEqual([{ arquivo: 'Apostila_Iniciante_Kofi_S1.md', motivo: 'Sem título (# ) na primeira linha' }]);
    expect(validas.map(({ titulo }) => titulo)).toEqual(['Válida']);
  });

  it('CONTEUDO-06 confere nome, subtópico, codificação e caractere nulo, título e repetição nessa ordem: vale a primeira recusa', () => {
    const { recusadas } = validar([
      arquivo('Resumo.md', 'Sem título\u0000'),
      arquivo('Apostila_Iniciante_Kofi_S9.md', 'Sem título\u0000'),
      arquivo('Apostila_Iniciante_Kofi_S1.md', 'Sem título\u0000'),
    ]);
    expect(recusadas.map(({ motivo }) => motivo)).toEqual(['Nome fora do padrão', 'Subtópico que não existe no Raio X do concurso', 'Caractere nulo no texto']);
  });
});

describe('codigoDaApostila', () => {
  it('CONTEUDO-03 junta o subtópico e a trilha', () => {
    expect([codigoDaApostila('DI-1.A', 'iniciante'), codigoDaApostila('DI-1.A', 'avancado')]).toEqual(['DI-1.A-INICIANTE', 'DI-1.A-AVANCADO']);
  });
});

describe('analisarApostilas', () => {
  it('CONTEUDO-01 conta novas, alteradas e iguais pelo código e o Markdown, e as novas e alteradas por trilha', () => {
    const { validas } = validar([
      arquivo('Apostila_Iniciante_Kofi_S1.md', '# Nova'),
      arquivo('Apostila_Canonica_Kofi_S1.md', '# Mudou'),
      arquivo('Apostila_Canonica_Kofi_S2.md', '# Igual'),
      arquivo('Apostila_Canonica_Kofi_S3.md', '# Outra nova'),
    ]);
    const existentes = new Map([
      ['S1-AVANCADO', '# Antes'],
      ['S2-AVANCADO', '# Igual'],
      ['S9-INICIANTE', '# Fora do envio'],
    ]);
    const analise = analisarApostilas(validas, existentes);
    expect(analise.novas.map(({ codigo }) => codigo)).toEqual(['S1-INICIANTE', 'S3-AVANCADO']);
    expect(analise.alteradas.map(({ codigo }) => codigo)).toEqual(['S1-AVANCADO']);
    expect(analise.iguais).toBe(1);
    expect(analise.porTrilha).toEqual({ iniciante: 1, avancado: 2 });
  });
});
