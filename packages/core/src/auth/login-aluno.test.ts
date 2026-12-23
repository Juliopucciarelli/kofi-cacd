import { describe, expect, it } from 'vitest';
import { chaveDoAvisoDeEntrada, nomePadraoDoEmail } from './login-aluno.js';

describe('chaveDoAvisoDeEntrada', () => {
  it.each(['email_nao_verificado', 'email_not_verified'])('AUTH-06 o código %s mostra o aviso do e-mail não verificado', (error) => {
    expect(chaveDoAvisoDeEntrada({ error })).toBe('login_email_nao_verificado');
  });

  it('AUTH-08 o código conta_desativada mostra o aviso da conta desativada', () => {
    expect(chaveDoAvisoDeEntrada({ error: 'conta_desativada' })).toBe('login_conta_desativada');
  });

  it.each(['account_not_linked', 'access_denied', 'unable_to_create_user', 'login_falhou', '<b>x</b>', 'constructor'])(
    'AUTH-07 AUTH-09 qualquer outro código (%s) mostra o aviso geral de login',
    (error) => {
      expect(chaveDoAvisoDeEntrada({ error })).toBe('login_falhou');
    },
  );

  it('AUTH-09 sem ?error não há aviso', () => {
    expect(chaveDoAvisoDeEntrada({})).toBeNull();
    expect(chaveDoAvisoDeEntrada({ error: '' })).toBeNull();
  });
});

describe('nomePadraoDoEmail', () => {
  it('AUTH-11 o nome padrão é a parte do e-mail antes do @', () => {
    expect(nomePadraoDoEmail('maria.souza@gmail.com')).toBe('maria.souza');
    expect(nomePadraoDoEmail('joao+cacd@empresa.com.br')).toBe('joao+cacd');
  });
});
