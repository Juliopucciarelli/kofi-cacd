import { readFileSync } from 'node:fs';

// Leitura do tokens.css para os testes de tema e de contraste: os valores vêm do arquivo, não de cópia.

const css = readFileSync(new URL('./tokens.css', import.meta.url), 'utf8');

/** As variáveis `--color-*` de um bloco do CSS, pelo seletor que abre o bloco. */
function coresDoBloco(abertura: string): Map<string, string> {
  const inicio = css.indexOf(abertura);
  if (inicio < 0) throw new Error(`tokens.css sem o bloco ${abertura}`);
  const corpo = css.slice(inicio + abertura.length, css.indexOf('\n}', inicio));
  return new Map([...corpo.matchAll(/--color-([\w-]+):\s*([^;]+);/g)].map(([, nome = '', valor = '']) => [nome, valor.trim()]));
}

export const CORES_CLARO = coresDoBloco('@theme {');
export const CORES_ESCURO = coresDoBloco('[data-tema="escuro"] {');

/** Escalas da marca: valor fixo nos dois temas. O resto são os tokens de função. */
export const ehEscala = (nome: string) => /^(petroleo|esmeralda|areia|neutro)-\d+$/.test(nome);

/** O hexadecimal de um token no tema, resolvendo `var(--color-…)`; o escuro herda do claro o que não redefine. */
export function corResolvida(nome: string, tema: 'claro' | 'escuro'): string {
  const valor = (tema === 'escuro' ? CORES_ESCURO.get(nome) : undefined) ?? CORES_CLARO.get(nome);
  if (!valor) throw new Error(`token --color-${nome} não existe`);
  const referencia = /^var\(--color-([\w-]+)\)$/.exec(valor)?.[1];
  return referencia ? corResolvida(referencia, tema) : valor;
}
