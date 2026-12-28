import { readFileSync } from 'node:fs';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const sqlLinhaDeBase = readFileSync(new URL('./migrations/0_init/migration.sql', import.meta.url), 'utf8');
const nomes = (regex: RegExp) => [...sqlLinhaDeBase.matchAll(regex)].map((achado) => achado[1] ?? '');

// O que a migration 6_discursivas_em_questoes remove da linha de base (req-018a, Q27).
const REMOVIDOS_PELAS_DISCURSIVAS = [
  'discursivas_questoes',
  'set_updated_at_discursivas_questoes',
  'idx_discursivas_concurso_disc_ano',
  'ck_questoes_me_alternativas',
  'questoes_gabarito_check',
];
// O que a migration 10_planos_precos_onda1 remove da linha de base (req-023a, Q14, AD-019).
const REMOVIDOS_PELOS_PLANOS = [
  'parcelamento_acrescimos',
  'set_updated_at_parcelamento_acrescimos',
  'parcelamento_acrescimos_acrescimo_pct_check',
  'parcelamento_acrescimos_parcelas_check',
  'planos_precos_parcelas_max_check',
];
const vigentes = (regex: RegExp) => nomes(regex).filter((nome) => ![...REMOVIDOS_PELAS_DISCURSIVAS, ...REMOVIDOS_PELOS_PLANOS].includes(nome));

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
    expect(tabelas.sort()).toEqual(
      [...vigentes(/^CREATE TABLE public\.(\w+) \(/gm), 'limites_requisicao', 'notificacoes', 'convites_admin'].sort(),
    );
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
    expect(gatilhos).toEqual(expect.arrayContaining(vigentes(/^CREATE TRIGGER (\w+) /gm)));
    expect(checks).toEqual(expect.arrayContaining([...vigentes(/CONSTRAINT (\w+) CHECK/g), 'ck_questoes_por_tipo']));
    expect(indices).toEqual(expect.arrayContaining(vigentes(/^CREATE (?:UNIQUE )?INDEX (\w+) /gm)));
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

describe('discursivas em questoes', () => {
  const concursoId = '0193f6a0-0000-7000-8000-0000000000d0';
  const rubrica = JSON.stringify([{ quesito_id: 'Q1', peso_percentual: 100 }]);
  const avaliacao = JSON.stringify({ criterio: 'clareza' });
  const ancoras = JSON.stringify([{ ancora_id: 1, texto_resposta_integral: 'Resposta modelo.' }]);
  let sequencia = 0;

  type Campos = Record<string, string | null>;
  const discursiva: Campos = {
    tipo: 'discursiva',
    gabarito: null,
    padrao_resposta: 'Resposta modelo.',
    disciplina: 'HB',
    tipo_tarefa: 'Dissertação',
    rubrica_analitica_nc: rubrica,
    avaliacao_linguistica_banca: avaliacao,
    cinco_versoes_ancora: ancoras,
  };
  const certoErrado: Campos = { tipo: 'certo_errado', gabarito: 'C' };

  function gravarQuestao(campos: Campos): Promise<string> {
    sequencia += 1;
    const todos: Campos = {
      id: `0193f6a0-0000-7000-8000-${String(sequencia).padStart(12, '0')}`,
      concurso_id: concursoId,
      codigo: `DISC-${sequencia}`,
      categoria_origem: 'cacd_oficial',
      enunciado: 'Enunciado.',
      ...campos,
    };
    const colunas = Object.keys(todos);
    const valores = colunas.map((_, indice) => `$${indice + 1}`);
    return erroDoInsert(`INSERT INTO questoes (${colunas.join(', ')}) VALUES (${valores.join(', ')})`, Object.values(todos));
  }

  beforeAll(async () => {
    await cliente.query("INSERT INTO concursos (id, sigla, nome) VALUES ($1, 'DISC', 'Discursivas')", [concursoId]);
  });

  it('IMPQ-31 aceita discursiva como tipo, tem as colunas da discursiva e não tem mais discursivas_questoes', async () => {
    const tipos = await linhas<{ valor: string }>("SELECT unnest(enum_range(NULL::tipo_questao))::text AS valor");
    expect(tipos.map((linha) => linha.valor)).toContain('discursiva');
    const colunas = await linhas<{ nome: string; nula: string }>(
      "SELECT column_name AS nome, is_nullable AS nula FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'questoes'",
    );
    const nulaPorColuna = new Map(colunas.map((linha) => [linha.nome, linha.nula]));
    for (const coluna of [
      'gabarito',
      'padrao_resposta',
      'disciplina',
      'tipo_tarefa',
      'idioma_resposta',
      'limite_oficial',
      'valor_pontos',
      'nota_atualizacao_2026',
      'rubrica_analitica_nc',
      'avaliacao_linguistica_banca',
      'cinco_versoes_ancora',
    ]) {
      expect(nulaPorColuna.get(coluna), coluna).toBe('YES');
    }
    expect(
      await linhas("SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'discursivas_questoes'"),
    ).toEqual([]);
  });

  it('IMPQ-32 aceita até 80 caracteres em questao_fonte e até 255 em caderno e em limite_oficial', async () => {
    const tamanhos = await linhas<{ nome: string; tamanho: number }>(
      `SELECT column_name AS nome, character_maximum_length AS tamanho FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'questoes' AND column_name IN ('questao_fonte', 'caderno', 'limite_oficial')
        ORDER BY column_name`,
    );
    expect(tamanhos).toEqual([
      { nome: 'caderno', tamanho: 255 },
      { nome: 'limite_oficial', tamanho: 255 },
      { nome: 'questao_fonte', tamanho: 80 },
    ]);
  });

  it('IMPQ-31 liga cada correção de discursivas_submissoes a uma questão de questoes', async () => {
    const [fk] = await linhas<{ coluna: string; tabela: string }>(
      `SELECT a.attname AS coluna, c.confrelid::regclass::text AS tabela
         FROM pg_constraint c JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = ANY (c.conkey)
        WHERE c.conname = 'discursivas_submissoes_questao_id_fkey'`,
    );
    expect(fk).toEqual({ coluna: 'questao_id', tabela: 'questoes' });
  });

  it('IMPQ-31 grava a discursiva completa e a objetiva com gabarito', async () => {
    expect(await gravarQuestao(discursiva)).toBe('aceito');
    expect(await gravarQuestao(certoErrado)).toBe('aceito');
  });

  it.each<[string, Campos]>([
    ['discursiva sem padrão de resposta', { ...discursiva, padrao_resposta: null }],
    ['discursiva sem rubrica', { ...discursiva, rubrica_analitica_nc: null }],
    ['discursiva com gabarito', { ...discursiva, gabarito: 'C' }],
    ['objetiva sem gabarito', { ...certoErrado, gabarito: null }],
    ['objetiva com padrão de resposta', { ...certoErrado, padrao_resposta: 'Texto.' }],
    ['múltipla escolha sem alternativas', { tipo: 'multipla_escolha', gabarito: 'A' }],
  ])('IMPQ-31 o CHECK recusa %s', async (_caso, campos) => {
    expect(await gravarQuestao(campos)).toBe('23514');
  });
});
