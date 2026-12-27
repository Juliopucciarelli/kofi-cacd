import { describe, expect, it } from 'vitest';
import { LIMITE_ARQUIVO_IMPORTACAO_BYTES } from '../constantes.js';
import { lerEnvioApostilas } from './envio.js';

const arquivo = (nome: string, conteudo = '# Título\n\nTexto.') => ({ nome, conteudo });

describe('lerEnvioApostilas', () => {
  it('CONTEUDO-07 recusa o envio sem nenhum arquivo', () => {
    expect(lerEnvioApostilas([])).toEqual({ tipo: 'recusado', motivo: 'O envio não tem nenhum arquivo.' });
  });

  it('CONTEUDO-07 recusa o envio inteiro quando um arquivo não termina em .md, dizendo qual', () => {
    expect(lerEnvioApostilas([arquivo('Apostila_Iniciante_Kofi_S1.md'), arquivo('notas.txt')])).toEqual({
      tipo: 'recusado',
      motivo: 'O arquivo notas.txt não é .md.',
    });
  });

  it('CONTEUDO-07 recusa o envio que soma mais de 25 MB e aceita o que soma 25 MB', () => {
    const metade = 'x'.repeat(LIMITE_ARQUIVO_IMPORTACAO_BYTES / 2);
    expect(lerEnvioApostilas([arquivo('a.md', metade), arquivo('b.md', `${metade}x`)])).toEqual({ tipo: 'recusado', motivo: 'O envio passa de 25 MB.' });
    expect(lerEnvioApostilas([arquivo('a.md', metade), arquivo('b.md', metade)]).tipo).toBe('lido');
  });

  it('CONTEUDO-07 conta os bytes em UTF-8, não os caracteres', () => {
    const acentos = 'ç'.repeat(LIMITE_ARQUIVO_IMPORTACAO_BYTES / 2 + 1);
    expect(lerEnvioApostilas([arquivo('a.md', acentos)])).toEqual({ tipo: 'recusado', motivo: 'O envio passa de 25 MB.' });
  });

  it('CONTEUDO-07 devolve os arquivos do envio válido, na ordem', () => {
    const arquivos = [arquivo('Apostila_Iniciante_Kofi_S1.md'), arquivo('Apostila_Canonica_Kofi_S1.MD')];
    expect(lerEnvioApostilas(arquivos)).toEqual({ tipo: 'lido', linhas: arquivos });
  });
});
