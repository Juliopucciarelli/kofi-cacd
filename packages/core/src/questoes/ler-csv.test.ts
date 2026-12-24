import { describe, expect, it } from 'vitest';
import { LIMITE_ARQUIVO_IMPORTACAO_BYTES } from '../constantes.js';
import { lerCsvQuestoes } from './ler-csv.js';

const CABECALHO = '"codigo","concurso_sigla","banca_sigla","assuntos_codigos","categoria_origem","tipo","enunciado","gabarito","classificacao"';
const LINHA = '"Q1","CACD","CEBRASPE","S1","cacd_oficial","certo_errado","Enunciado","C","nuclear_direta"';

describe('lerCsvQuestoes', () => {
  it('IMPQ-15 recusa o arquivo que não está em UTF-8', () => {
    expect(lerCsvQuestoes(`${CABECALHO}\r\n"Q1","CACD","CEBRASPE","S1","cacd_oficial","certo_errado","Hist\uFFFDria","C","nuclear_direta"`)).toEqual({
      tipo: 'recusado',
      motivo: 'O arquivo não está em UTF-8.',
    });
  });

  it('IMPQ-15 recusa o arquivo que passa de 25 MB', () => {
    expect(lerCsvQuestoes(`${CABECALHO}\n${'x'.repeat(LIMITE_ARQUIVO_IMPORTACAO_BYTES)}`)).toEqual({ tipo: 'recusado', motivo: 'O arquivo passa de 25 MB.' });
  });

  it('IMPQ-15 recusa o arquivo que passa de 20.000 linhas e aceita o de 20.000', () => {
    const linhas = (total: number) => Array.from({ length: total }, (_, i) => LINHA.replace('"Q1"', `"Q${i + 1}"`)).join('\n');
    expect(lerCsvQuestoes(`${CABECALHO}\n${linhas(20_001)}`)).toEqual({ tipo: 'recusado', motivo: 'O arquivo passa de 20.000 linhas.' });
    const noLimite = lerCsvQuestoes(`${CABECALHO}\n${linhas(20_000)}`);
    expect(noLimite.tipo === 'lido' && noLimite.linhas.length).toBe(20_000);
  });

  it('IMPQ-15 recusa o arquivo sem as colunas obrigatórias, dizendo quais faltam', () => {
    expect(lerCsvQuestoes('"codigo","enunciado","gabarito"\n"Q1","Texto","C"')).toEqual({
      tipo: 'recusado',
      motivo: 'Faltam colunas no cabeçalho: concurso_sigla, banca_sigla, assuntos_codigos, categoria_origem, tipo, classificacao.',
    });
  });

  it('IMPQ-15 recusa o arquivo sem nenhuma linha depois do cabeçalho', () => {
    expect(lerCsvQuestoes(`${CABECALHO}\r\n\r\n`)).toEqual({ tipo: 'recusado', motivo: 'O arquivo não tem nenhuma linha.' });
  });

  it('IMPQ-17 lê o CSV sem o BOM e com o texto exato dos campos com aspas e quebras de linha', () => {
    const enunciado = 'Leia o texto "A Paz".\r\nDepois, julgue o item, com atenção.';
    const texto = `\uFEFF${CABECALHO}\r\n"Q1","CACD","CEBRASPE","S1","cacd_oficial","certo_errado","${enunciado.replaceAll('"', '""')}","C","nuclear_direta"\r\n`;
    const leitura = lerCsvQuestoes(texto);
    expect(leitura.tipo).toBe('lido');
    if (leitura.tipo !== 'lido') return;
    expect(Object.keys(leitura.linhas[0]?.valores ?? {})[0]).toBe('codigo');
    expect(leitura.linhas[0]?.valores.codigo).toBe('Q1');
    expect(leitura.linhas[0]?.valores.enunciado).toBe(enunciado);
    expect(leitura.linhas[0]?.numero).toBe(2);
  });
});
