// Ambiente válido e falso para os testes do worker. Nenhum valor aqui é segredo real.
export const ambienteDeTeste = {
  NODE_ENV: 'test',
  DATABASE_URL: 'postgresql://kofi:kofi@127.0.0.1:5432/kofi_test',
  CHAVE_CIFRA_DADOS: Buffer.alloc(32, 7).toString('base64'),
  CHAVE_HASH_CPF: 'chave-de-teste-do-hash-do-cpf-0123456789',
};
