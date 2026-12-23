/** IP de quem chamou: o primeiro valor de x-forwarded-for, ou null (ADMAUTH-47, AD-012). */
export function ipDaRequisicao(cabecalhos: Headers): string | null {
  return cabecalhos.get('x-forwarded-for')?.split(',')[0]?.trim() || null;
}
