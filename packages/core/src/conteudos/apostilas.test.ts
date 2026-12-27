import { describe, expect, it } from 'vitest';
import { analisarApostilas, codigoDaApostila, validarApostilas } from './apostilas.js';

const arquivo = (nome: string, conteudo = '# Título\n\nTexto.') => ({ nome, conteudo });

describe('validarApostilas', () => {
  it('CONTEUDO-03 aceita os nomes Apostila_Iniciante_Kofi_<código>.md e Apostila_Canonica_Kofi_<código>.md, com a trilha e o código pelo nome', () => {
    const { validas, recusadas } = validarApostilas([arquivo('Apostila_Iniciante_Kofi_DI-1.A.md'), arquivo('Apostila_Canonica_Kofi_DI-1.A.md')]);
    expect(recusadas).toEqual([]);
    expect(validas.map(({ arquivo: nome, codigo, subtopicoCodigo, trilha }) => ({ nome, codigo, subtopicoCodigo, trilha }))).toEqual([
      { nome: 'Apostila_Iniciante_Kofi_DI-1.A.md', codigo: 'DI-1.A-INICIANTE', subtopicoCodigo: 'DI-1.A', trilha: 'iniciante' },
      { nome: 'Apostila_Canonica_Kofi_DI-1.A.md', codigo: 'DI-1.A-AVANCADO', subtopicoCodigo: 'DI-1.A', trilha: 'avancado' },
    ]);
  });

  it('CONTEUDO-03 recusa com "Nome fora do padrão" o nome com outro prefixo, outra trilha, sem código ou com a extensão em maiúsculas', () => {
    const nomes = ['Apostila_Avancada_Kofi_DI-1.A.md', 'apostila_iniciante_kofi_DI-1.A.md', 'Apostila_Iniciante_Kofi_.md', 'Resumo_DI-1.A.md', 'Apostila_Iniciante_Kofi_DI-1.A.MD'];
    const { validas, recusadas } = validarApostilas(nomes.map((nome) => arquivo(nome)));
    expect(validas).toEqual([]);
    expect(recusadas).toEqual(nomes.map((nome) => ({ arquivo: nome, motivo: 'Nome fora do padrão' })));
  });

  it('CONTEUDO-03 guarda o Markdown sem o BOM do UTF-8', () => {
    const { validas } = validarApostilas([arquivo('Apostila_Iniciante_Kofi_S1.md', '\uFEFF# Título\n\nTexto.')]);
    expect(validas[0]?.corpoMd).toBe('# Título\n\nTexto.');
  });
});

describe('codigoDaApostila', () => {
  it('CONTEUDO-03 junta o subtópico e a trilha', () => {
    expect([codigoDaApostila('DI-1.A', 'iniciante'), codigoDaApostila('DI-1.A', 'avancado')]).toEqual(['DI-1.A-INICIANTE', 'DI-1.A-AVANCADO']);
  });
});

describe('analisarApostilas', () => {
  it('CONTEUDO-01 conta novas, alteradas e iguais pelo código e o Markdown, e as novas e alteradas por trilha', () => {
    const { validas } = validarApostilas([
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
