import { MENSAGENS } from '@kofi/ui';
import { describe, expect, it } from 'vitest';
import { ITENS_ALUNO, RECURSOS_TOPO } from './itens';

const TERMOS = ['Alice', 'Elora', 'nós', 'folhas', 'Atlas', 'Âncoras'];

/** Termo como palavra inteira, sem diferenciar maiúsculas; letras acentuadas contam como letra. */
function contemTermo(texto: string, termo: string): boolean {
  return new RegExp(`(?<!\\p{L})${termo}(?!\\p{L})`, 'iu').test(texto);
}

describe('termos proibidos', () => {
  it('CASCA-34 a busca acha o termo como palavra inteira e ignora palavras que só o contêm', () => {
    expect(contemTermo('Entre nós dois', 'nós')).toBe(true);
    expect(contemTermo('ATLAS do edital', 'Atlas')).toBe(true);
    expect(contemTermo('Algo deu errado do nosso lado', 'nós')).toBe(false);
    expect(contemTermo('Atlasiano', 'Atlas')).toBe(false);
  });

  it('CASCA-34 nenhum texto do catálogo nem rótulo do menu traz "Alice", "Elora", "nós", "folhas", "Atlas" ou "Âncoras"', () => {
    const textos = [
      ...Object.values(MENSAGENS).flatMap((mensagem) => [mensagem.texto, 'titulo' in mensagem ? mensagem.titulo : '']),
      ...ITENS_ALUNO.map((item) => item.rotulo),
      ...RECURSOS_TOPO.map((recurso) => recurso.rotulo),
    ];
    expect(textos.length).toBeGreaterThan(10);
    const achados = textos.flatMap((texto) => TERMOS.filter((termo) => contemTermo(texto, termo)).map((termo) => `${termo} em "${texto}"`));
    expect(achados).toEqual([]);
  });
});
