/** Nome da conta quando o Google não manda `name`: a parte do e-mail antes do `@` (AUTH-11). */
export function nomePadraoDoEmail(email: string): string {
  return email.slice(0, email.indexOf('@'));
}
