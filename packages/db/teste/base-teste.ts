import pg from 'pg';

export const NOME_BASE_TESTE = 'kofi_test';
const NOME_BASE_SOMBRA = 'kofi_test_shadow';

// BASE-53: a única base em que os testes escrevem é a kofi_test.
export function exigirBaseDeTeste(url: string | undefined): URL {
  if (!url) throw new Error('DATABASE_URL_TEST não definida: os testes de integração não rodam sem ela');
  const endereco = new URL(url);
  const nome = decodeURIComponent(endereco.pathname.slice(1));
  if (nome !== NOME_BASE_TESTE) {
    throw new Error(`Testes de integração recusados: a base "${nome}" não é ${NOME_BASE_TESTE}`);
  }
  return endereco;
}

export function trocarBase(endereco: URL, nome: string): string {
  const copia = new URL(endereco.href);
  copia.pathname = `/${nome}`;
  return copia.href;
}

export function urlBaseSombra(endereco: URL): string {
  return trocarBase(endereco, NOME_BASE_SOMBRA);
}

export async function criarBaseSeFaltar(endereco: URL, nome: string): Promise<void> {
  const cliente = new pg.Client({ connectionString: trocarBase(endereco, 'postgres') });
  await cliente.connect();
  try {
    const existe = await cliente.query('SELECT 1 FROM pg_database WHERE datname = $1', [nome]);
    if (existe.rowCount === 0) await cliente.query(`CREATE DATABASE "${nome}"`);
  } finally {
    await cliente.end();
  }
}

// BASE-54: confere a base na própria conexão que apaga, antes de qualquer TRUNCATE.
export async function limparBase(url: string): Promise<void> {
  const cliente = new pg.Client({ connectionString: url });
  await cliente.connect();
  try {
    const atual = await cliente.query<{ nome: string }>('SELECT current_database() AS nome');
    const nome = atual.rows[0]?.nome;
    if (nome !== NOME_BASE_TESTE) {
      throw new Error(`Limpeza recusada: a conexão aponta para "${nome}", não para ${NOME_BASE_TESTE}`);
    }
    const tabelas = await cliente.query<{ tabela: string }>(
      "SELECT tablename AS tabela FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'",
    );
    if (tabelas.rows.length === 0) return;
    const lista = tabelas.rows.map((linha) => `public."${linha.tabela}"`).join(', ');
    await cliente.query(`TRUNCATE ${lista} RESTART IDENTITY CASCADE`);
  } finally {
    await cliente.end();
  }
}
