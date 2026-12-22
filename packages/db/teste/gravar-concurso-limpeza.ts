import pg from 'pg';

// Usado por limpeza-a e limpeza-b, que gravam o mesmo concurso. Se a base não fosse limpa entre os
// arquivos, o segundo a rodar esbarraria no UNIQUE (sigla) e acharia mais de uma linha.
export async function gravarConcursoDeLimpeza(): Promise<{ antes: string; depois: string }> {
  const cliente = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await cliente.connect();
  try {
    const contar = async () =>
      (await cliente.query<{ total: string }>('SELECT count(*) AS total FROM concursos')).rows[0]?.total ?? '';
    const antes = await contar();
    await cliente.query(
      "INSERT INTO concursos (id, sigla, nome) VALUES ('0193f6a0-0000-7000-8000-000000000001', 'LIMPEZA', 'Teste de limpeza')",
    );
    return { antes, depois: await contar() };
  } finally {
    await cliente.end();
  }
}
