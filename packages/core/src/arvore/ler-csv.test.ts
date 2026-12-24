import { describe, expect, it } from 'vitest';
import { LIMITE_ARQUIVO_IMPORTACAO_BYTES } from '../constantes.js';
import { ROTULOS_FAIXA } from './faixas.js';
import { lerCsvArvore } from './ler-csv.js';

const CABECALHO = '"codigo","pai_codigo","nivel_arvore","ordem","nome","faixa_incidencia_ref"';

describe('lerCsvArvore', () => {
  it('ARVORE-15 recusa o arquivo que não está em UTF-8', () => {
    expect(lerCsvArvore(`${CABECALHO}\r\n"F1","","1","1","Hist\uFFFDria",""`)).toEqual({ tipo: 'recusado', motivo: 'O arquivo não está em UTF-8.' });
  });

  it('ARVORE-15 recusa o arquivo que passa de 25 MB', () => {
    const grande = `${CABECALHO}\n${'x'.repeat(LIMITE_ARQUIVO_IMPORTACAO_BYTES)}`;
    expect(lerCsvArvore(grande)).toEqual({ tipo: 'recusado', motivo: 'O arquivo passa de 25 MB.' });
  });

  it('ARVORE-15 recusa o arquivo sem as colunas obrigatórias, dizendo quais faltam', () => {
    expect(lerCsvArvore('"codigo","nome","ordem"\n"F1","História","1"')).toEqual({
      tipo: 'recusado',
      motivo: 'Faltam colunas no cabeçalho: pai_codigo, nivel_arvore, faixa_incidencia_ref.',
    });
  });

  it('ARVORE-15 recusa o arquivo sem nenhuma linha depois do cabeçalho', () => {
    expect(lerCsvArvore(`${CABECALHO}\r\n\r\n`)).toEqual({ tipo: 'recusado', motivo: 'O arquivo não tem nenhuma linha.' });
    expect(lerCsvArvore('')).toEqual({ tipo: 'recusado', motivo: 'Faltam colunas no cabeçalho: codigo, pai_codigo, nivel_arvore, ordem, nome, faixa_incidencia_ref.' });
  });

  it('ARVORE-15 recusa o texto que não é um CSV válido', () => {
    expect(lerCsvArvore(`${CABECALHO}\n"F1","","1","1","aspas sem fim,""`)).toEqual({ tipo: 'recusado', motivo: 'O arquivo não é um CSV válido.' });
  });

  it('ARVORE-15 lê o CSV com BOM, aspas, CRLF e quebra de linha dentro do campo, com o número da linha no arquivo', () => {
    const texto = `\uFEFF${CABECALHO}\r\n"F1","","1","1","História, do Brasil",""\r\n"F1.1","F1","2","1","Linha um\r\nLinha dois",""\r\n"F1.1.1","F1.1","3","1","Colônia","A"\r\n`;
    const leitura = lerCsvArvore(texto);
    expect(leitura.tipo).toBe('lido');
    if (leitura.tipo !== 'lido') return;
    expect(leitura.linhas.map((linha) => linha.numero)).toEqual([2, 3, 5]);
    expect(leitura.linhas[0]?.valores).toEqual({ codigo: 'F1', pai_codigo: '', nivel_arvore: '1', ordem: '1', nome: 'História, do Brasil', faixa_incidencia_ref: '' });
    expect(leitura.linhas[1]?.valores.nome).toBe('Linha um\r\nLinha dois');
    expect(leitura.linhas[2]?.valores.faixa_incidencia_ref).toBe('A');
  });
});

describe('faixas', () => {
  it('ARVORE-19 as faixas se chamam Muito Alta (A), Alta (B), Média (C) e Complementar (D)', () => {
    expect(ROTULOS_FAIXA).toEqual({ A: 'Muito Alta', B: 'Alta', C: 'Média', D: 'Complementar' });
  });
});
