import { LIMITE_ARQUIVO_IMPORTACAO_BYTES } from '../constantes.js';
import type { Leitura } from '../importacao/ler-csv.js';

/** Um arquivo .md do envio: o nome e o texto, já decodificado como UTF-8 pelo navegador. */
export interface ArquivoMd {
  nome: string;
  conteudo: string;
}

const recusado = (motivo: string): Leitura<ArquivoMd> => ({ tipo: 'recusado', motivo });

/**
 * Confere o envio inteiro antes de olhar cada arquivo (CONTEUDO-07): sem nenhum arquivo, com um arquivo
 * que não termina em .md ou somando mais de 25 MB, o envio todo é recusado.
 */
export function lerEnvioApostilas(arquivos: readonly ArquivoMd[]): Leitura<ArquivoMd> {
  if (arquivos.length === 0) return recusado('O envio não tem nenhum arquivo.');
  const foraDoMd = arquivos.find(({ nome }) => !nome.toLowerCase().endsWith('.md'));
  if (foraDoMd) return recusado(`O arquivo ${foraDoMd.nome} não é .md.`);
  const codificador = new TextEncoder();
  const bytes = arquivos.reduce((soma, { conteudo }) => soma + codificador.encode(conteudo).length, 0);
  if (bytes > LIMITE_ARQUIVO_IMPORTACAO_BYTES) return recusado('O envio passa de 25 MB.');
  return { tipo: 'lido', linhas: [...arquivos] };
}
