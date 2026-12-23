// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { cleanup, render, within } from '@testing-library/react';
import type { ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import PaginaInicial from '../page';
import PaginaPrivacidade from './privacidade/page';
import PaginaReembolso from './reembolso/page';
import PaginaTermos from './termos/page';

vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams('') }));

afterEach(cleanup);

/** Lê um arquivo de dentro de um zip (o .docx é um zip), só com node:zlib. */
function lerDoZip(zip: Buffer, nome: string): string {
  const fim = zip.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  let posicao = zip.readUInt32LE(fim + 16);
  for (let entrada = 0; entrada < zip.readUInt16LE(fim + 10); entrada += 1) {
    const tamanhoNome = zip.readUInt16LE(posicao + 28);
    if (zip.toString('utf8', posicao + 46, posicao + 46 + tamanhoNome) === nome) {
      const local = zip.readUInt32LE(posicao + 42);
      const inicio = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
      const dados = zip.subarray(inicio, inicio + zip.readUInt32LE(posicao + 20));
      return (zip.readUInt16LE(posicao + 10) === 0 ? dados : inflateRawSync(dados)).toString('utf8');
    }
    posicao += 46 + tamanhoNome + zip.readUInt16LE(posicao + 30) + zip.readUInt16LE(posicao + 32);
  }
  throw new Error(`${nome} não está no zip`);
}

const ENTIDADES: Record<string, string> = { '&quot;': '"', '&apos;': "'", '&amp;': '&', '&lt;': '<', '&gt;': '>' };

/** Os parágrafos do .docx com texto, na ordem do documento, incluindo as células da tabela. */
function paragrafosDoDocx(arquivo: string): string[] {
  // Os testes rodam a partir da raiz do repositório (como os de ferramentas/).
  const zip = readFileSync(`docs/engenharia/Documentos_Juridicos_Kofi/${arquivo}`);
  const xml = lerDoZip(zip, 'word/document.xml');
  return (xml.match(/<w:p[ >][\s\S]*?<\/w:p>/g) ?? [])
    .map((paragrafo) =>
      [...paragrafo.matchAll(/<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>/g)].map(([, texto]) => (texto ?? '').replace(/&\w+;/g, (e) => ENTIDADES[e] ?? e)).join(''),
    )
    .filter((texto) => texto.trim() !== '');
}

/** Os blocos de texto da página, na ordem em que aparecem. */
function blocosDaPagina(pagina: ReactElement): string[] {
  const { container } = render(pagina);
  const artigo = container.querySelector('article');
  if (!artigo) throw new Error('a página não tem <article>');
  return [...artigo.querySelectorAll('h1, h2, p, th, td')].map((elemento) => elemento.textContent ?? '');
}

const PAGINAS = [
  { caminho: '/termos', docx: '01_Termos_de_Uso_Kofi.docx', pagina: <PaginaTermos /> },
  { caminho: '/privacidade', docx: '02_Politica_de_Privacidade_LGPD_Kofi.docx', pagina: <PaginaPrivacidade /> },
  { caminho: '/reembolso', docx: '03_Politica_de_Reembolso_Kofi.docx', pagina: <PaginaReembolso /> },
];

describe('páginas jurídicas', () => {
  it.each(PAGINAS)('AUTH-19 $caminho mostra o texto do $docx palavra por palavra, na mesma ordem', ({ docx, pagina }) => {
    expect(blocosDaPagina(pagina)).toEqual(paragrafosDoDocx(docx));
  });

  it('AUTH-19 os títulos do .docx viram o h1 e os h2 da página', () => {
    const { container } = render(<PaginaTermos />);
    expect(container.querySelector('h1')?.textContent).toBe('Termos de Uso — Kofi CACD');
    expect([...container.querySelectorAll('h2')].map((h2) => h2.textContent)).toHaveLength(15);
    expect(container.querySelector('h2')?.textContent).toBe('1. Identificação da Plataforma');
  });

  it('AUTH-19 os campos em branco aparecem como estão no .docx', () => {
    const { container } = render(<PaginaTermos />);
    expect(container.textContent).toContain('[DATA DO LANÇAMENTO COMERCIAL]');
    expect(container.textContent).toContain('[Kofi Concursos — razão social e CNPJ em formalização, a preencher antes da abertura de vendas pagas]');
  });

  it('AUTH-19 a tabela de dados da Política de Privacidade é uma tabela, com cabeçalho e 5 linhas de 3 colunas', () => {
    const { container } = render(<PaginaPrivacidade />);
    const tabela = container.querySelector('table');
    expect(tabela).not.toBeNull();
    const cabecalho = [...(tabela as HTMLTableElement).querySelectorAll('thead th')].map((th) => th.textContent);
    expect(cabecalho).toEqual(['Categoria', 'Dados Tratados', 'Finalidade Específica']);
    const linhas = [...(tabela as HTMLTableElement).querySelectorAll('tbody tr')];
    expect(linhas.map((linha) => linha.querySelectorAll('td').length)).toEqual([3, 3, 3, 3, 3]);
    expect(linhas.map((linha) => linha.querySelector('td')?.textContent)).toEqual([
      'Identificação e Conta',
      'Faturamento e Fiscal',
      'Progresso Pedagógico',
      'Segurança e Antipirataria',
      'Suporte',
    ]);
  });

  it.each(PAGINAS)('AUTH-20 $caminho tem um link para / e o mesmo rodapé de /', ({ pagina }) => {
    const rodapeDaEntrada = render(<PaginaInicial />).container.querySelector('footer')?.outerHTML;
    cleanup();
    const { container } = render(pagina);

    expect(within(container).getByRole('link', { name: 'Voltar para a página inicial' }).getAttribute('href')).toBe('/');
    expect(rodapeDaEntrada).toContain('/reembolso');
    expect(container.querySelector('footer')?.outerHTML).toBe(rodapeDaEntrada);
  });
});

describe('no celular', () => {
  const TODAS = [{ caminho: '/', pagina: <PaginaInicial /> }, ...PAGINAS];

  it.each(TODAS)('AUTH-23 em $caminho, todo link e botão tem altura mínima de 44px (min-h-11)', ({ pagina }) => {
    const { container } = render(pagina);
    const alvos = [...container.querySelectorAll('a, button')];
    expect(alvos.length).toBeGreaterThan(0);
    for (const alvo of alvos) expect(alvo.className.split(/\s+/), alvo.textContent ?? '').toContain('min-h-11');
  });

  it.each(TODAS)('AUTH-23 em $caminho, nenhum elemento tem largura fixa maior que 360px', ({ pagina }) => {
    const { container } = render(pagina);
    for (const elemento of container.querySelectorAll('*')) {
      const classes = elemento.getAttribute('class') ?? '';
      for (const [, largura] of classes.matchAll(/(?:^|\s)(?:min-)?w-\[(\d+)px\]/g)) expect(Number(largura)).toBeLessThanOrEqual(360);
      const estilo = (elemento as HTMLElement).style;
      if (estilo?.width?.endsWith('px')) expect(Number.parseFloat(estilo.width)).toBeLessThanOrEqual(360);
    }
  });
});
