/** CSV no formato dos arquivos da carga (BOM, tudo entre aspas, CRLF): as colunas dadas primeiro, depois as que as linhas trazem. */
export function csvDaCarga(colunasPrimeiro: readonly string[], linhas: readonly Record<string, string>[]): string {
  const colunas = [...new Set([...colunasPrimeiro, ...linhas.flatMap((linha) => Object.keys(linha))])];
  const campo = (valor: string) => `"${valor.replaceAll('"', '""')}"`;
  return `\uFEFF${[colunas, ...linhas.map((linha) => colunas.map((coluna) => linha[coluna] ?? ''))].map((valores) => valores.map(campo).join(',')).join('\r\n')}\r\n`;
}
