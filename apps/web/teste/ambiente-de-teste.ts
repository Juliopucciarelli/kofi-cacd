// Ambiente válido e falso para os testes do web. Nenhum valor aqui é segredo real.
export const ambienteWebDeTeste = {
  NODE_ENV: 'test',
  DATABASE_URL: 'postgresql://kofi:kofi@127.0.0.1:5432/kofi_test',
  CHAVE_CIFRA_DADOS: Buffer.alloc(32, 9).toString('base64'),
  CHAVE_HASH_CPF: 'chave-de-teste-do-hash-do-cpf-web-0123456789',
  BETTER_AUTH_SECRET: 'segredo-de-teste-do-better-auth-0123456789',
  BETTER_AUTH_URL: 'http://localhost:3000',
};
