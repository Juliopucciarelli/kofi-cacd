import pg from 'pg';
import { expect, it } from 'vitest';

// Os arquivos limpeza-a e limpeza-b gravam o mesmo concurso. Se a base não fosse limpa entre os
// arquivos, o segundo a rodar esbarraria no UNIQUE (sigla) e acharia mais de uma linha.
it('BASE-54 começa cada arquivo de teste com as tabelas vazias', async () => {
  const cliente = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await cliente.connect();
  try {
    const antes = await cliente.query<{ total: string }>('SELECT count(*) AS total FROM concursos');
    expect(antes.rows[0]?.total).toBe('0');
    await cliente.query(
      "INSERT INTO concursos (id, sigla, nome) VALUES ('0193f6a0-0000-7000-8000-000000000001', 'LIMPEZA', 'Teste de limpeza')",
    );
    const depois = await cliente.query<{ total: string }>('SELECT count(*) AS total FROM concursos');
    expect(depois.rows[0]?.total).toBe('1');
  } finally {
    await cliente.end();
  }
});
