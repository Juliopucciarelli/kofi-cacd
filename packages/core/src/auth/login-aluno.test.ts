import { describe, expect, it } from 'vitest';
import { nomePadraoDoEmail } from './login-aluno.js';

describe('nomePadraoDoEmail', () => {
  it('AUTH-11 o nome padrão é a parte do e-mail antes do @', () => {
    expect(nomePadraoDoEmail('maria.souza@gmail.com')).toBe('maria.souza');
    expect(nomePadraoDoEmail('joao+cacd@empresa.com.br')).toBe('joao+cacd');
  });
});
