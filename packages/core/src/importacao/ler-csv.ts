import Papa from 'papaparse';
import { LIMITE_ARQUIVO_IMPORTACAO_BYTES } from '../constantes.js';

/** Uma linha de dados do CSV: o número da linha no arquivo (o cabeçalho é a 1) e os valores por coluna. */
export interface LinhaCsv {
  numero: number;
  valores: Readonly<Record<string, string>>;
}

/** O arquivo de uma importação lido: recusado inteiro com o motivo, ou os itens dele (linhas do CSV, arquivos .md). */
export type Leitura<L> = { tipo: 'recusado'; motivo: string } | { tipo: 'lido'; linhas: L[] };

export type LeituraCsv = Leitura<LinhaCsv>;

const recusado = (motivo: string): LeituraCsv => ({ tipo: 'recusado', motivo });

/**
 * Lê o CSV de uma importação (ARVORE-15, IMPQ-15). O texto chega já decodificado como UTF-8: um byte
 * inválido vira U+FFFD, então a presença desse caractere marca um arquivo que não está em UTF-8.
 */
export function lerCsv(texto: string, regras: { colunasObrigatorias: readonly string[]; maximoLinhas?: number }): LeituraCsv {
  if (texto.includes('\uFFFD')) return recusado('O arquivo não está em UTF-8.');
  if (new TextEncoder().encode(texto).length > LIMITE_ARQUIVO_IMPORTACAO_BYTES) return recusado('O arquivo passa de 25 MB.');

  const conteudo = texto.startsWith('\uFEFF') ? texto.slice(1) : texto;
  const registros: { campos: string[]; linha: number }[] = [];
  let inicio = 0;
  let linhaDoInicio = 1;
  let invalido = false;
  Papa.parse<string[]>(conteudo, {
    delimiter: ',',
    skipEmptyLines: 'greedy',
    step: (resultado) => {
      if (resultado.errors.length > 0) invalido = true;
      // O cursor marca o fim do registro; a linha dele é a do primeiro caractere depois do fim anterior.
      const fim = resultado.meta.cursor;
      const trecho = conteudo.slice(inicio, fim);
      const quebrasAntes = trecho.length - trecho.trimStart().length;
      const linha = linhaDoInicio + contarQuebras(trecho.slice(0, quebrasAntes));
      registros.push({ campos: resultado.data, linha });
      linhaDoInicio += contarQuebras(trecho);
      inicio = fim;
    },
  });
  if (invalido) return recusado('O arquivo não é um CSV válido.');

  const [cabecalho, ...dados] = registros;
  const colunas = (cabecalho?.campos ?? []).map((coluna) => coluna.trim());
  const faltando = regras.colunasObrigatorias.filter((coluna) => !colunas.includes(coluna));
  if (faltando.length > 0) return recusado(`Faltam colunas no cabeçalho: ${faltando.join(', ')}.`);
  if (dados.length === 0) return recusado('O arquivo não tem nenhuma linha.');
  if (regras.maximoLinhas !== undefined && dados.length > regras.maximoLinhas) {
    return recusado(`O arquivo passa de ${regras.maximoLinhas.toLocaleString('pt-BR')} linhas.`);
  }

  return {
    tipo: 'lido',
    linhas: dados.map(({ campos, linha }) => ({
      numero: linha,
      valores: Object.fromEntries(colunas.map((coluna, i) => [coluna, campos[i] ?? ''])),
    })),
  };
}

function contarQuebras(trecho: string): number {
  return trecho.split('\n').length - 1;
}
