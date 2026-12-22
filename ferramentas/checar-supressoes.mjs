// BASE-03: recusa @ts-ignore sempre, e @ts-expect-error ou eslint-disable sem
// um REQ (REQ-006), um ID de critério (BASE-03) ou um link na mesma linha.
// Uso: node ferramentas/checar-supressoes.mjs [pasta...]  (padrão: apps packages)
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const EXTENSOES = /\.(ts|tsx|mts|cts|js|jsx|mjs|cjs)$/;
const PASTAS_IGNORADAS = new Set(['node_modules', 'dist', '.next', 'coverage', 'gerado']);
const JUSTIFICATIVA = /REQ-\d{3}|\b[A-Z]+-\d{2,}\b|https?:\/\//;

function* arquivos(pasta) {
  for (const entrada of readdirSync(pasta, { withFileTypes: true })) {
    if (PASTAS_IGNORADAS.has(entrada.name)) continue;
    const caminho = join(pasta, entrada.name);
    if (entrada.isDirectory()) yield* arquivos(caminho);
    else if (EXTENSOES.test(entrada.name)) yield caminho;
  }
}

function problemaDaLinha(linha) {
  // BASE-03: @ts-ignore nunca; @ts-expect-error e eslint-disable só com justificativa.
  if (linha.includes('@ts-ignore')) return '@ts-ignore não é permitido; use @ts-expect-error com justificativa'; // BASE-03
  const diretiva = linha.match(/@ts-expect-error|eslint-disable[\w-]*/); // BASE-03
  if (diretiva && !JUSTIFICATIVA.test(linha)) {
    return `${diretiva[0]} sem REQ, ID de critério ou link na mesma linha`;
  }
  return null;
}

const pastas = process.argv.length > 2 ? process.argv.slice(2) : ['apps', 'packages'];
const problemas = [];
for (const pasta of pastas) {
  for (const arquivo of arquivos(pasta)) {
    readFileSync(arquivo, 'utf8')
      .split('\n')
      .forEach((linha, indice) => {
        const problema = problemaDaLinha(linha);
        if (problema) problemas.push(`${arquivo}:${indice + 1}: ${problema}`);
      });
  }
}

if (problemas.length > 0) {
  console.error(problemas.join('\n'));
  process.exit(1);
}
