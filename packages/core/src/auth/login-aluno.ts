/** Nome da conta quando o Google não manda `name`: a parte do e-mail antes do `@` (AUTH-11). */
export function nomePadraoDoEmail(email: string): string {
  return email.slice(0, email.indexOf('@'));
}

/**
 * Qual aviso mostrar em `/` quando o login Google volta com `?error=` (AUTH-06 a AUTH-09). O valor
 * recebido nunca é mostrado: qualquer código que não seja um dos dois conhecidos vira o aviso geral.
 */
export function chaveDoAvisoDeEntrada(busca: { error?: string | null }): 'login_email_nao_verificado' | 'login_conta_desativada' | 'login_falhou' | null {
  const { error } = busca;
  if (!error) return null;
  if (error === 'email_nao_verificado' || error === 'email_not_verified') return 'login_email_nao_verificado';
  if (error === 'conta_desativada') return 'login_conta_desativada';
  return 'login_falhou';
}
