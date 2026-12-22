import { readFileSync } from 'node:fs';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const sqlLinhaDeBase = readFileSync(new URL('./migrations/0_init/migration.sql', import.meta.url), 'utf8');
const nomes = (regex: RegExp) => [...sqlLinhaDeBase.matchAll(regex)].map((achado) => achado[1] ?? '');

let cliente: pg.Client;

beforeAll(async () => {
  cliente = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await cliente.connect();
});

afterAll(async () => {
  await cliente.end();
});

async function linhas<T extends pg.QueryResultRow>(sql: string, parametros: unknown[] = []): Promise<T[]> {
  return (await cliente.query<T>(sql, parametros)).rows;
}

async function erroDoInsert(sql: string, parametros: unknown[] = []): Promise<string> {
  try {
    await cliente.query(sql, parametros);
  } catch (erro) {
    return (erro as { code?: string }).code ?? 'sem código';
  }
  return 'aceito';
}

describe('migrations numa base vazia', () => {
  it('BASE-12 cria as 64 tabelas da kofi mais limites_requisicao, notificacoes e convites_admin', async () => {
    const tabelas = (
      await linhas<{ nome: string }>(
        "SELECT table_name AS nome FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE' AND table_name <> '_prisma_migrations'",
      )
    ).map((linha) => linha.nome);
    const daKofi = nomes(/^CREATE TABLE public\.(\w+) \(/gm);
    expect(daKofi).toHaveLength(64);
    expect(tabelas.sort()).toEqual([...daKofi, 'limites_requisicao', 'notificacoes', 'convites_admin'].sort());
  });

  it('BASE-12 cria a view materializada vw_atlas e a função f_unaccent', async () => {
    expect(await linhas("SELECT 1 FROM pg_matviews WHERE schemaname = 'public' AND matviewname = 'vw_atlas'")).toHaveLength(1);
    const [resultado] = await linhas<{ texto: string }>("SELECT f_unaccent('Diplomação Itamaraty') AS texto");
    expect(resultado?.texto).toBe('Diplomacao Itamaraty');
  });

  it('BASE-12 cria os gatilhos, os CHECKs e os índices da kofi', async () => {
    const gatilhos = (await linhas<{ nome: string }>('SELECT tgname AS nome FROM pg_trigger WHERE NOT tgisinternal')).map((l) => l.nome);
    const checks = (await linhas<{ nome: string }>("SELECT conname AS nome FROM pg_constraint WHERE contype = 'c'")).map((l) => l.nome);
    const indices = (await linhas<{ nome: string }>("SELECT indexname AS nome FROM pg_indexes WHERE schemaname = 'public'")).map((l) => l.nome);
    expect(gatilhos).toEqual(expect.arrayContaining(nomes(/^CREATE TRIGGER (\w+) /gm)));
    expect(checks).toEqual(expect.arrayContaining(nomes(/CONSTRAINT (\w+) CHECK/g)));
    expect(indices).toEqual(expect.arrayContaining(nomes(/^CREATE (?:UNIQUE )?INDEX (\w+) /gm)));
    expect(nomes(/^CREATE TRIGGER (\w+) /gm).length).toBeGreaterThan(0);
  });

  it.each([
    ['notificacoes', ['id', 'usuario_id', 'concurso_id', 'tipo', 'titulo', 'corpo', 'link', 'lida_em', 'created_at']],
    ['convites_admin', ['id', 'email', 'token_hash', 'expira_em', 'aceito_em', 'criado_por', 'created_at']],
  ])('BASE-13 cria a tabela %s com as colunas do design', async (tabela, colunas) => {
    const lidas = await linhas<{ nome: string }>(
      "SELECT column_name AS nome FROM information_schema.columns WHERE table_schema = 'public' AND table_name = $1 ORDER BY ordinal_position",
      [tabela],
    );
    expect(lidas.map((linha) => linha.nome)).toEqual(colunas);
  });

  it('BASE-17 nenhuma coluna id uuid tem DEFAULT no banco', async () => {
    const comDefault = await linhas<{ tabela: string }>(
      "SELECT table_name AS tabela FROM information_schema.columns WHERE table_schema = 'public' AND column_name = 'id' AND data_type = 'uuid' AND column_default IS NOT NULL",
    );
    expect(comDefault).toEqual([]);
  });

  it('BASE-17 recusa um INSERT por SQL que omite o id', async () => {
    expect(await erroDoInsert("INSERT INTO concursos (sigla, nome) VALUES ('SEMID', 'Sem id')")).toBe('23502');
    expect(await erroDoInsert("INSERT INTO configuracoes (chave, valor_json) VALUES ('sem_id', '1')")).toBe('23502');
  });

  it('BASE-21 recusa duas linhas de configuracoes com a mesma chave e concurso_id nulo', async () => {
    const inserir = (id: string) =>
      erroDoInsert("INSERT INTO configuracoes (id, chave, valor_json) VALUES ($1, 'teto_teste', '1')", [id]);
    expect(await inserir('0193f6a0-0000-7000-8000-0000000000a1')).toBe('aceito');
    expect(await inserir('0193f6a0-0000-7000-8000-0000000000a2')).toBe('23505');
  });

  it('BASE-21 recusa duas linhas com a mesma chave e o mesmo concurso, e aceita outro concurso', async () => {
    const concursos = ['0193f6a0-0000-7000-8000-0000000000c1', '0193f6a0-0000-7000-8000-0000000000c2'];
    for (const [indice, id] of concursos.entries()) {
      await cliente.query('INSERT INTO concursos (id, sigla, nome) VALUES ($1, $2, $2)', [id, `CONC${indice}`]);
    }
    const inserir = (id: string, concursoId: string) =>
      erroDoInsert("INSERT INTO configuracoes (id, chave, concurso_id, valor_json) VALUES ($1, 'por_concurso', $2, '1')", [
        id,
        concursoId,
      ]);
    expect(await inserir('0193f6a0-0000-7000-8000-0000000000b1', concursos[0] ?? '')).toBe('aceito');
    expect(await inserir('0193f6a0-0000-7000-8000-0000000000b2', concursos[0] ?? '')).toBe('23505');
    expect(await inserir('0193f6a0-0000-7000-8000-0000000000b3', concursos[1] ?? '')).toBe('aceito');
  });
});
