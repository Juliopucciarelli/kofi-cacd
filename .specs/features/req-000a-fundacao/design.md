# req-000a-fundacao Design

**Spec**: `.specs/features/req-000a-fundacao/spec.md`
**Status**: Draft
**Reviewed**: review.md

---

## Architecture Overview

Monorepo pnpm com dois apps e cinco pacotes. Os pacotes compilam com `tsc -b` (project references) para
`dist/`; web, worker e Vitest consomem o mesmo código (AD-003). O banco é o PostgreSQL 17, com uma
migration de linha de base copiada da `kofi` e uma migration de ajustes.

```mermaid
flowchart LR
  subgraph web[apps/web - Next 16]
    R[app/api/v1/**/route.ts] --> W[servidor/rotas: rotaAluno, rotaAdmin]
    A[app/api/auth/...all] --> BA[servidor/auth: betterAuth]
    S[app/api/saude] --> Q
    W --> BA
    W --> SV[servidor/&lt;dominio&gt;]
  end
  subgraph worker[apps/worker]
    J[jobs/limites.limpar.ts] --> Q
    B[pg-boss] --> J
  end
  W --> L[(consumirLimite)]
  BA -- customStorage.consume --> L
  SV --> Q[packages/db/src/consultas]
  W --> O[packages/integracoes/observabilidade: pino + Sentry]
  worker --> O
  Q --> C[packages/core: erros, ids, cripto]
  Q --> PG[(PostgreSQL 17)]
  L --> PG
  B --> PG
```

Pedido numa rota protegida:

```mermaid
sequenceDiagram
  participant N as Navegador
  participant W as rotaAluno/rotaAdmin
  participant BA as Better Auth
  participant L as consumirLimite
  participant S as serviço
  N->>W: requisição + cookie
  W->>BA: getSession(headers)
  BA-->>W: sessão ou nula (lida no banco, sem cookieCache)
  W->>W: sem sessão/inativo 401 · papel errado 403
  W->>L: consumir("u:{usuarioId}", 60 s, limite da configuração)
  L-->>W: permitido ou retryAfter (429)
  W->>W: entrada.safeParse (400)
  W->>S: executar({ sessao, params, entrada })
  S-->>W: resultado ou ErroDominio
  W->>W: saida.parse (remove campo extra) · mapeia erro · log
  W-->>N: JSON + x-request-id
```

A ordem dentro do wrapper é fixa: sessão, papel, rate-limit, entrada, serviço, saída. O rate-limit vem
depois da sessão porque a chave é o usuário. Nada é escrito antes da validação da entrada.

---

## Code Reuse Analysis

O repositório não tem código: só `docs/`, skills e `scripts/sync-skills.mjs`. Nada a reutilizar no
código. O reuso é da base e das bibliotecas:

| O quê | Onde | Como |
| --- | --- | --- |
| Schema completo (64 tabelas, `vw_atlas`, `f_unaccent`, gatilhos, CHECKs, índices GIN) | base `kofi` local | `pg_dump -s -O -x` vira `packages/db/prisma/migrations/0_init/migration.sql`, sem `\restrict` nem `set_config`. Teste de 2026-12-21: zero drift |
| Modelos Prisma | `prisma db pull` da base migrada | 64 modelos com nomes da PRD; só se acrescenta `@default(uuid(7))` nos `id` |
| Dados de referência | base `kofi` (só leitura) | copiados para `packages/db/seed/dados.ts` na S2: concursos, bancas, edital e preços |
| Rate-limit atômico | `customStorage.consume` do Better Auth 1.7.31 | uma única função `consumirLimite` serve o Better Auth e os wrappers |
| Argon2id | exemplo oficial do Better Auth com `@node-rs/argon2` | `emailAndPassword.password.hash/verify` |

### Integration Points

| System | Integration Method |
| --- | --- |
| PostgreSQL | Prisma 7 + `@prisma/adapter-pg` (pool `pg`) em `packages/db`; pg-boss com a mesma `DATABASE_URL` e schema `pgboss` |
| Better Auth | `prismaAdapter` de `better-auth/adapters/prisma`, mapeado para `usuarios`, `sessoes`, `contas`, `verificacoes` |
| Sentry | `@sentry/nextjs` no web e `@sentry/node` no worker; só iniciam com `SENTRY_DSN` |
| GitHub Actions | `.github/workflows/ci.yml` com serviço `postgres:17` e `POSTGRES_DB=kofi_test` |

---

## Components

### Workspace e ferramentas

- **Purpose**: monorepo, compilação, lint, testes e CI (BASE-01 a BASE-08).
- **Location**: raiz (`package.json`, `pnpm-workspace.yaml`, `tsconfig.base.json`, `tsconfig.json` com references, `eslint.config.mjs`, `vitest.workspace.ts`, `knip.json`, `.jscpd.json`, `.gitignore`, `.env.example`), `.github/workflows/ci.yml`, `ferramentas/eslint/supressao-com-id.mjs`.
- **Interfaces**: scripts `build` (`tsc -b && pnpm --filter web build`), `lint`, `typecheck` (`tsc -b --noEmit` nos pacotes e `tsc --noEmit` no web), `test`, `test:integracao`, `jscpd`, `knip`, `db:migrate`, `db:seed`, `db:generate`.
- **Dependencies**: pnpm (`packageManager`), TypeScript 5.9, ESLint 10 + `typescript-eslint` + `eslint-config-next`, Vitest 5 + `@vitest/coverage-v8`, `knip`, `jscpd`.
- **Regras de lint**: `no-restricted-imports` em `packages/core/**` (BASE-02) e em `apps/web/app/**` para `@kofi/core/cripto` (R13); `@typescript-eslint/no-explicit-any` (BASE-04); `no-restricted-properties` para `dados_fiscais_usuario` fora de `packages/db/src/consultas/usuarios.ts` (N10).
- **Supressões (BASE-03)**: ficam fora do ESLint, porque uma diretiva `eslint-disable` silenciaria a própria regra (R12). O script `ferramentas/checar-supressoes.mjs` varre `apps/` e `packages/` e falha com arquivo e linha quando acha `@ts-ignore`, ou `@ts-expect-error`/`eslint-disable*` sem `REQ-\d{3}`, um ID `[A-Z]+-\d{2}` ou uma URL na mesma linha. `pnpm lint` = `eslint . && node ferramentas/checar-supressoes.mjs`.
- **O que `pnpm test` roda (R9)**: o workspace do Vitest com os projetos `unidade` (pacotes e apps, sem banco) e `integracao` (`*.integration.test.ts`, com `kofi_test`). `pnpm test` roda os dois. A CI chama só `pnpm test`, com o serviço Postgres. BASE-11 é um teste de integração em `packages/db` que roda `prisma migrate diff --from-migrations prisma/migrations --to-schema prisma/schema.prisma --exit-code` e espera código 0.
- **Cobertura**: `coverage.thresholds.lines = 80` no projeto Vitest de `packages/core` (BASE-05).
- **Reuses**: nada.

### `packages/core`

- **Purpose**: regras puras usadas por todos.
- **Location**: `packages/core/src/`
- **Interfaces**:
  - `erros.ts`: `CODIGOS_ERRO` (objeto `as const` código → `{ status, mensagem }`), `type CodigoErro`, `class ErroDominio(codigo: CodigoErro, detalhes?: Record<string, unknown>)` (BASE-40). Códigos iniciais: `nao_autenticado` 401, `sem_permissao` 403, `entrada_invalida` 400, `limite_excedido` 429, `erro_interno` 500, com as mensagens de Q9.
  - `ids/gerar-id.ts`: `gerarId(): string`, UUID v7 (48 bits de ms + `crypto.getRandomValues`), para inserts por SQL e seeds (BASE-16, BASE-17).
  - `cripto/cifra.ts`: `cifrar(texto, chave: Buffer): string` e `decifrar(cifrado, chave): string`, com AES-256-GCM, IV aleatório de 12 bytes e formato `v1:<base64(iv|tag|ct)>`. Tag inválida lança erro (BASE-14, BASE-15). `calcularHashBusca(cpfNormalizado, chave): string` faz HMAC-SHA256 em hex.
- **Dependencies**: só `node:crypto`. Exceção à regra "core sem Node": `node:crypto` é puro e não faz I/O.
- **Exports**: `@kofi/core` (raiz: `erros`, `ids`) roda no navegador. A cifra sai só pelo subcaminho `@kofi/core/cripto` (`exports` do `package.json`), fora do `index` raiz, para `node:crypto` nunca entrar no bundle do cliente (R13).

### `packages/contracts`

- **Purpose**: schemas Zod compartilhados.
- **Location**: `packages/contracts/src/`
- **Interfaces**:
  - `ambiente.ts`: `AmbienteBase` (`DATABASE_URL`, `NODE_ENV`, `SENTRY_DSN?`, `CHAVE_CIFRA_DADOS` em base64 de 32 bytes, `CHAVE_HASH_CPF`), `AmbienteWeb` (+ `BETTER_AUTH_SECRET` ≥ 32, `BETTER_AUTH_URL`, `GOOGLE_CLIENT_ID?`, `GOOGLE_CLIENT_SECRET?`), `AmbienteWorker`. `lerAmbiente(schema, env)` lança erro com os nomes das chaves inválidas, nunca os valores (BASE-09). Um teste compara as chaves dos schemas com `.env.example` (BASE-10).
  - `configuracoes.ts`: `ESQUEMAS_CONFIGURACAO` (chave → schema Zod do `valor_json`) e `type ChaveConfiguracao`. Domínio do Dev B a partir da `026`.
  - `erros.ts`: `RespostaErro` (`{ erro: { codigo, mensagem, campos? } }`).

### `packages/db`

- **Purpose**: schema, migrations, seed e consultas.
- **Location**: `packages/db/prisma/` (`schema.prisma`, `migrations/0_init`, `migrations/1_ajustes_fundacao`), `packages/db/prisma.config.ts`, `packages/db/seed/`, `packages/db/src/`.
- **Interfaces**:
  - `cliente.ts`: `prisma` (singleton com `PrismaPg`), `encerrarPrisma()`.
  - `consultas/configuracoes.ts`: `lerConfiguracao<C extends ChaveConfiguracao>(chave: C, concursoId?: string)`. Busca a linha do concurso e a global numa query (`ORDER BY concurso_id NULLS LAST LIMIT 1`), valida com o schema da chave e lança erro com a chave se não achar (BASE-19, BASE-20). Cache em memória de 60 s por processo.
  - `consultas/limites.ts`: `consumirLimite(chave, janelaSeg, max): Promise<{ permitido: boolean; retryAfterSeg: number | null }>`, com um único `INSERT ... ON CONFLICT (chave) DO UPDATE` que zera a janela vencida e incrementa a vigente, devolvendo a contagem (BASE-30, BASE-39). `limparLimitesVencidos(agora): Promise<number>` (BASE-47).
  - `consultas/usuarios.ts`: `gravarDadosFiscais(usuarioId, dados, chaves)` e `lerDadosFiscais(usuarioId, chaves)`. Cifram CPF, CEP, número e telefone com `core/cripto` e gravam `cpf_hash_busca` (BASE-14).
  - `consultas/eventos.ts`: `inserirEventoProduto(evento)`.
  - `consultas/saude.ts`: `verificarBanco(): Promise<boolean>` (`SELECT 1` com timeout de 2 s).
  - `seed/index.ts`: `semear(prisma)` com `createMany({ skipDuplicates: true })` (`ON CONFLICT DO NOTHING`) por chave natural (BASE-22, BASE-23). Cada chave tem uma restrição UNIQUE que a sustenta. As cinco primeiras já existem na `kofi` (lido em 2026-12-21) e a última vem da `1_ajustes_fundacao` (R5):

    | Tabela | Chave natural | Restrição |
    | --- | --- | --- |
    | `concursos` | `sigla` | `UNIQUE (sigla)` |
    | `bancas` | `sigla` | `UNIQUE (sigla)` |
    | `editais` | `(concurso_id, numero)` | `UNIQUE (concurso_id, numero)` |
    | `planos_precos` | `(concurso_id, produto_codigo)` | `UNIQUE (concurso_id, produto_codigo)` |
    | `feriados` | `data_feriado` | `UNIQUE (data_feriado)` |
    | `configuracoes` | `(chave, concurso_id)` | `uq_configuracoes_chave_concurso` (nova) |
- **Dependencies**: `prisma`, `@prisma/client`, `@prisma/adapter-pg`, `pg`, `@kofi/core`, `@kofi/contracts`.
- **Camadas**: `db` importa `core` (cifra e ids) e `contracts` (schemas de configuração). `core` nunca importa `db`.

### `packages/integracoes/observabilidade`

- **Purpose**: logger e configuração do Sentry, iguais em web e worker.
- **Location**: `packages/integracoes/src/observabilidade/`
- **Interfaces**:
  - `criarLogger(nome): Logger` com pino em JSON e `redact` com caminhos curinga (`*.cpf`, `*.*.cpf` etc.) gerados a partir de `CHAVES_SENSIVEIS` (BASE-41). O pino não tem redação recursiva, por isso também passa um `formatters.log` que percorre o objeto e troca as chaves sensíveis em qualquer profundidade.
  - `opcoesSentry(dsn?)`: objeto simples (sem importar o SDK) com `dataCollection` (`userInfo: false`, `cookies: false`, `httpHeaders: false`, `httpBodies: []`, `urlQueryParams: false`), `tracesSampleRate: 0` (sem transações na `000a`), `beforeSend: limparEventoSentry` e `beforeBreadcrumb: limparBreadcrumb` (R10).
  - `limparEventoSentry(evento)`: remove `request.data`, `request.cookies`, `request.query_string`, `request.headers.authorization` e `cookie`, `user.ip_address`, e aplica `CHAVES_SENSIVEIS` em `extra` e `contexts` (BASE-42).
  - `limparBreadcrumb(b)`: tira a query string de `data.url` e remove `data` de breadcrumbs `http`/`fetch` com cabeçalhos.
  - `definirCapturador(fn)` e `capturarErro(erro, contexto)`: cada app chama `definirCapturador(Sentry.captureException)` com o SDK que ele iniciou (`@sentry/nextjs` no web, `@sentry/node` no worker). Sem DSN, nada é definido e `capturarErro` não faz nada (BASE-44). Assim, `integracoes` não depende de nenhum SDK do Sentry, e não há dois clientes (R11).
- **Dependencies**: `pino`. Nenhum SDK do Sentry.
- **Navegador**: a `000a` não inicia o Sentry no cliente; só `sentry.server.config.ts` e `sentry.edge.config.ts`. Quem ligar o Sentry no cliente usa as mesmas opções.

### `apps/web/servidor/auth`

- **Purpose**: instância única do Better Auth (BASE-24 a BASE-30).
- **Location**: `apps/web/servidor/auth/auth.ts`, `apps/web/servidor/auth/senha.ts`, `apps/web/app/api/auth/[...all]/route.ts`.
- **Senha (R14)**: `senha.ts` exporta `hashSenha(senha)` e `verificarSenha({ hash, password })`, com Argon2id do `@node-rs/argon2` nos parâmetros do exemplo oficial (`memoryCost 65536`, `timeCost 3`, `parallelism 4`, `outputLen 32`). Usadas em `emailAndPassword.password` e pelo factory `criarAdminTeste({ email, senha }): Promise<{ usuarioId }>` em `apps/web/teste/fabricas.ts`. O factory grava `usuarios` (papel `admin`) e `contas` (`provider_id 'credential'`, `account_id` = id do usuário, `password` = `hashSenha`).
- **Resposta 429 do login (R3)**: a rota `[...all]` envolve o `toNextJsHandler`. Quando a resposta é 429, troca o corpo por `{ erro: { codigo: 'limite_excedido', mensagem } }` de `CODIGOS_ERRO` e mantém o cabeçalho de espera do Better Auth, devolvido também como `Retry-After`.
- **Verificado no pacote 1.7.31 (R2)**: `rateLimit.customStorage.consume(key, { window, max }) => Promise<{ allowed, retryAfter }>`, atômico por contrato, e `customRules` aceitando função `(request, currentRule) => Awaitable<false | Rule>` (`@better-auth/core/dist/types/init-options.d.mts`, linhas 148-173 e 213-215, sandbox 2026-12-21).
- **Configuração**:
  - `database: prismaAdapter(prisma, { provider: 'postgresql' })`; `advanced.database.generateId: false` (o Prisma gera o v7).
  - Mapeamento: `user.modelName 'usuarios'` (`name→nome`, `emailVerified→email_verificado`, `image→imagem_url`, `createdAt→created_at`, `updatedAt→updated_at`), `session 'sessoes'`, `account 'contas'` (`accountId→account_id`, `providerId→provider_id`, `password`, `refreshTokenExpiresAt→refresh_token_expires_at`, ...), `verification 'verificacoes'`.
  - `user.additionalFields`: `papel` (`input: false`, default `aluno`), `ativo` (`input: false`) (BASE-28).
  - `emailAndPassword: { enabled: true, disableSignUp: true, minPasswordLength: 12, password: { hash, verify } }` com Argon2id (BASE-18, BASE-25).
  - `account.accountLinking: { enabled: false, disableImplicitLinking: true }` (BASE-26). `disableImplicitLinking` sozinho deixava o `/link-social` explícito ligado: achado do Verifier.
  - `socialProviders.google` só quando as duas variáveis existem (BASE-29).
  - `session.cookieCache` desligado, sem configurar (BASE-27).
  - `rateLimit: { enabled: true, window: 60, customStorage: { consume: (k, r) => consumirLimite('auth:' + k, r.window, r.max) }, customRules: { '/sign-in/*': async () => ({ window: 60, max: await lerConfiguracao('limite_login_por_minuto') }) } }` (BASE-30).
- **Dependencies**: `better-auth`, `@node-rs/argon2`, `@kofi/db`.

### `apps/web/servidor/rotas`

- **Purpose**: os dois únicos wrappers de rota (BASE-31 a BASE-40, BASE-43).
- **Location**: `apps/web/servidor/rotas/rota.ts`
- **Interfaces**:
  - `rotaAluno<E, S>({ entrada?: ZodType<E>, saida: ZodType<S>, executar })` e `rotaAdmin(...)`, os dois sobre `criarRota(papel)` interno. Devolvem `(req, ctx) => Promise<Response>`.
  - `executar({ sessao: { usuarioId, papel }, params, entrada, requestId })`.
  - Entrada: `searchParams` em GET e corpo JSON nos demais métodos. Erros do Zod viram `campos: [{ campo: path.join('.'), problema: issue.code }]`, sem `message` (que pode ecoar valor) (BASE-35).
  - Corpo que não é JSON válido, ou acima de 1 MB (`content-length` ou contagem na leitura), responde 400 `entrada_invalida` com `campos: []`, sem ir ao Sentry (R8). Coberto por um teste BASE-35.
  - Erro desconhecido: `capturarErro` e corpo de `erro_interno` (BASE-38). Saída que não passa no schema cai no mesmo caminho.
  - Log: uma linha por requisição com `{ requestId, rota, metodo, status, duracaoMs, usuarioId }` (BASE-43). `requestId` vem de `crypto.randomUUID()` e volta no cabeçalho `x-request-id`.
- **Dependencies**: `servidor/auth`, `@kofi/core`, `@kofi/db`, `@kofi/integracoes`.

### `apps/web/servidor/eventos`

- **Purpose**: `registrarEvento(nome: NomeEventoProduto, dados)` (BASE-45, BASE-46).
- **Location**: `apps/web/servidor/eventos/registrar-evento.ts`; lista `EVENTOS_PRODUTO` em `packages/contracts/src/eventos.ts`.
- **Comportamento**: grava com o `prisma` global, fora da transação de quem chama, porque uma falha dentro da transação a abortaria. Em caso de erro, chama `capturarErro` e devolve `void`, sem relançar.
- **Lista inicial**: `conta_criada`. A `001` é a primeira a emitir; cada feature acrescenta os seus nomes num commit pequeno.

### `apps/web` (páginas e saúde)

- `app/layout.tsx` com `<html lang="pt-BR">` e `app/page.tsx` com o nome do produto. A `000b` e a `028a` substituem a página (BASE-52).
- `app/api/saude/route.ts`, fora dos wrappers: `verificarBanco()` dá 200 ou 503 (BASE-51).
- `instrumentation.ts` e `sentry.*.config.ts` com `opcoesSentry`.
- `next.config.ts`: `withSentryConfig` só quando há DSN.

### `apps/worker`

- **Purpose**: pg-boss e jobs (BASE-47 a BASE-50).
- **Location**: `apps/worker/src/index.ts`, `apps/worker/jobs/limites.limpar.ts`, `apps/worker/src/registrar-job.ts`.
- **Interfaces**:
  - `registrarJob(boss, { fila, executar, retryLimit = 2, retryDelay = 30, retryBackoff = true })`: `createQueue` e `work(fila, { includeMetadata: true }, ...)`. O `retryCount` só vem em `JobWithMetadata` com `includeMetadata: true` (`pg-boss/dist/types.d.ts:1336`, 12.43.0, R4). Envolve `executar`; quando `job.retryCount >= retryLimit` e o handler falha, chama `capturarErro` e loga `{ fila, jobId }` sem `data`, depois relança (BASE-49).
  - `limites.limpar`: chama `limparLimitesVencidos(new Date())` (idempotente) e é agendado com `boss.schedule('limites.limpar', '0 4 * * *', null, { tz: 'America/Sao_Paulo' })` (BASE-47, BASE-48).
  - `SIGTERM`/`SIGINT`: `boss.stop({ graceful: true, timeout: 30000 })`, `encerrarPrisma()` e `process.exit(0)` (BASE-50).

### Banco de teste

- **Location**: `packages/db/teste/preparar-base.ts` (globalSetup do Vitest de integração) e `packages/db/teste/limpar.ts` (setupFile).
- **Fluxo**: lê `DATABASE_URL_TEST` e aborta se o nome da base não for exatamente `kofi_test`, antes de abrir conexão de escrita (BASE-53). Cria a base se faltar, roda `prisma migrate deploy` e exporta `DATABASE_URL`. Antes de cada arquivo, `limpar.ts` roda `SELECT current_database()` na mesma conexão que vai limpar e aborta se não for `kofi_test`. Só então faz `TRUNCATE` de todas as tabelas de `public` exceto `_prisma_migrations`, com `RESTART IDENTITY CASCADE` (BASE-54). A segunda checagem roda no processo que apaga, então vale mesmo se a variável exportada não chegar ao worker do Vitest (R1).
- Os testes de integração rodam com `fileParallelism: false`, porque compartilham a base.

---

## Data Models

Migration `1_ajustes_fundacao` (BASE-12 a BASE-21), testada no PostgreSQL temporário em 2026-12-21 sem drift:

```sql
-- configuracoes por concurso (Q2-1)
ALTER TABLE configuracoes DROP CONSTRAINT configuracoes_pkey;
ALTER TABLE configuracoes ADD COLUMN id uuid;  -- linhas existentes recebem v7 gerado no SQL da migration
ALTER TABLE configuracoes ALTER COLUMN id SET NOT NULL, ADD PRIMARY KEY (id);
ALTER TABLE configuracoes ADD CONSTRAINT uq_configuracoes_chave_concurso UNIQUE NULLS NOT DISTINCT (chave, concurso_id);

-- ids só pela aplicação (Q2-3, AD-001): DROP DEFAULT em toda coluna id com gen_random_uuid()

-- Better Auth (roteiro item 25)
ALTER TABLE contas ADD COLUMN password text, ADD COLUMN refresh_token_expires_at timestamptz;
ALTER TABLE usuarios DROP COLUMN senha_hash_argon2;   -- 0 linhas na kofi

-- cifra (roteiro item 25): cep, endereco_numero, telefone passam a text (texto cifrado)
ALTER TABLE dados_fiscais_usuario ALTER COLUMN cep TYPE text, ALTER COLUMN endereco_numero TYPE text, ALTER COLUMN telefone TYPE text;
ALTER TABLE dados_fiscais_usuario
  ADD CONSTRAINT ck_dados_fiscais_cifrados CHECK (
    cpf_ciphertext LIKE 'v1:%' AND cep LIKE 'v1:%' AND endereco_numero LIKE 'v1:%'
    AND (telefone IS NULL OR telefone LIKE 'v1:%'));   -- R15; tabela vazia na kofi

-- rate-limit (Q2-2, AD-004)
CREATE TABLE limites_requisicao (
  chave varchar(200) PRIMARY KEY, contagem integer NOT NULL,
  janela_inicio timestamptz NOT NULL, janela_fim timestamptz NOT NULL);
CREATE INDEX idx_limites_requisicao_fim ON limites_requisicao (janela_fim);

-- sineta (roteiro item 25)
CREATE TABLE notificacoes (
  id uuid PRIMARY KEY, usuario_id uuid NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  concurso_id uuid NOT NULL REFERENCES concursos(id) ON DELETE CASCADE,
  tipo varchar(60) NOT NULL, titulo varchar(200) NOT NULL, corpo text NOT NULL, link text,
  lida_em timestamptz, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX idx_notificacoes_usuario ON notificacoes (usuario_id, concurso_id, created_at DESC);

-- convites de admin (roteiro item 25; regras na 015)
CREATE TABLE convites_admin (
  id uuid PRIMARY KEY, email varchar(255) NOT NULL, token_hash char(64) NOT NULL UNIQUE,
  expira_em timestamptz NOT NULL, aceito_em timestamptz,
  criado_por uuid REFERENCES usuarios(id) ON DELETE SET NULL, created_at timestamptz NOT NULL DEFAULT now());
```

Depois do `db pull`, o `schema.prisma` recebe `@default(uuid(7))` em cada `id` uuid.

### Parâmetros de `configuracoes` (R6)

Contrato de `ESQUEMAS_CONFIGURACAO`. As 5 primeiras chaves já existem na `kofi` com estes nomes e valores.
`valor_json` guarda o valor puro (número ou objeto), validado pelo schema da chave.

| Chave | Schema Zod do valor | Escopo | Valor inicial |
| --- | --- | --- | --- |
| `ia_teto_mensal_idiomas_pago` | `z.number().int().positive()` | global | `300` |
| `ia_teto_mensal_discursivas_pago` | `z.number().int().positive()` | global | `40` |
| `ia_hardcap_diario_usd_free` | `z.number().positive()` | global | `15.0` |
| `ia_alerta_diario_usd` | `z.number().positive()` | global | `5.0` |
| `simulado_min_participantes` | `z.number().int().positive()` | global | `30` |
| `free_apostilas` | `z.number().int().nonnegative()` | global | `8` |
| `free_questoes_mesma_banca` | `z.number().int().nonnegative()` | global | `40` |
| `free_questoes_inedita` | `z.number().int().nonnegative()` | global | `40` |
| `free_dossies_atualidades` | `z.number().int().nonnegative()` | global | `1` |
| `free_rodadas_idiomas_por_frente` | `z.number().int().nonnegative()` | global | `3` |
| `free_discursivas` | `z.number().int().nonnegative()` | global | `2` |
| `faixas_cortes_pct` | `z.object({ A, B, C })`, cada um `z.number().int().min(1).max(99)`, com `A < B < C` | concurso CACD | `{ "A": 40, "B": 60, "C": 75 }` |
| `cronograma_horas_semana` | `z.object({ minimo, maximo, sugestao })`, inteiros, `minimo ≤ sugestao ≤ maximo` | global | `{ "minimo": 4, "maximo": 70, "sugestao": 20 }` |
| `cronograma_recalculos_por_hora` | `z.number().int().positive()` | global | `20` |
| `avisos_vigencia_dias` | `z.array(z.number().int().positive())` | global | `[30, 7]` |
| `limite_login_por_minuto` | `z.number().int().positive()` | global | `10` |
| `limite_requisicoes_por_minuto` | `z.number().int().positive()` | global | `120` |

A faixa D não tem corte: é o restante (REQ-017).

---

## Must never

| # | Mechanism |
| --- | --- |
| N1 | `.gitignore` da raiz (BASE-08), mais um teste que roda `git check-ignore` nos caminhos proibidos. A CI roda a mesma suíte. Nenhuma chave tem valor no código: só `.env.example` com nomes |
| N2 | `criarLogger` em `integracoes/observabilidade` é o único logger: `redact` mais o formatador recursivo com `CHAVES_SENSIVEIS`. O ESLint proíbe `console.*` fora de testes (`no-console`) |
| N3 | `dataCollection` desligado em `opcoesSentry` e `beforeSend: limparEventoSentry` em web e worker. Os dois apps importam as mesmas opções |
| N4 | `rotaAdmin` confere `papel === 'admin'` antes do rate-limit e do serviço; o papel vem do banco via `getSession`, nunca do cliente |
| N5 | `accountLinking: { enabled: false, disableImplicitLinking: true }` (sem vínculo implícito nem por `/link-social`) e `usuarios.email UNIQUE` |
| N6 | `additionalFields.papel.input: false`, mais o default `aluno` do banco |
| N7 | Sessão lida do banco a cada requisição: `cookieCache` não é ligado |
| N8 | `preparar-base.ts` aborta pelo nome em `DATABASE_URL_TEST`, e `limpar.ts` confere `current_database()` na própria conexão antes de cada `TRUNCATE` |
| N9 | Seed só com `createMany({ skipDuplicates: true })` (`ON CONFLICT DO NOTHING`); nenhum `update` nem `upsert` no seed |
| N10 | `gravarDadosFiscais` é a única escrita em `dados_fiscais_usuario` e sempre cifra. O ESLint (`no-restricted-properties`) bloqueia `dados_fiscais_usuario` fora de `consultas/usuarios.ts`, e `ck_dados_fiscais_cifrados` recusa no banco qualquer valor sem o prefixo `v1:`, inclusive por SQL direto (R15) |
| N11 | `saida.parse` no wrapper: o `z.object` do Zod 4 remove chaves não declaradas |

---

## Risks & Concerns

| Concern | Location (file:line) | Impact | Mitigation |
| --- | --- | --- | --- |
| O Prisma não representa `NULLS NOT DISTINCT`: uma migration futura gerada pelo Prisma pode recriar o UNIQUE sem ele | `packages/db/prisma/schema.prisma` (`configuracoes`) | Dois valores globais para a mesma chave | Comentário no modelo e teste BASE-21 na suíte de integração |
| `X-Forwarded-For` pode ser forjado; o Better Auth usa `localhost` como IP em dev/test | `servidor/auth/auth.ts` | Rate-limit de login contornável em produção | Na `000a`, testes enviam o cabeçalho. O chore de deploy configura `ipAddressHeaders`/`trustedProxies` para o proxy do Railway |
| O pool do `pg` do Prisma 7 não tem timeout de conexão por padrão | `packages/db/src/cliente.ts` | Requisição presa com o banco fora; `/api/saude` não responde 503 | `connectionTimeoutMillis: 5000` no `PrismaPg`; `verificarBanco` com timeout de 2 s |
| Bibliotecas fora de `bibliotecas.md`: `@node-rs/argon2`, `pg`, `@prisma/adapter-pg`, `@vitest/coverage-v8`, `typescript-eslint`, `@sentry/nextjs`, `@sentry/node` | `docs/engenharia/bibliotecas.md` | O processo exige aprovação do Dev B (colaboracao §3) | Seção "Aprovação do Dev B" abaixo; `bibliotecas.md` atualizado na S1 |
| `schema.prisma`, migrations e `erros.ts` são arquivos dos dois devs | `colaboracao.md` §3 | Conflito ou mudança sem aceite | Mesma seção de aprovação; a migration entra num único commit |
| Linhas existentes de `configuracoes` recebem `id` na migration, sem a aplicação | `1_ajustes_fundacao` | `id` v4 se a migration usar `gen_random_uuid()` | A migration gera v7 em SQL (função temporária criada e removida na própria migration) |

---

## Tech Decisions

| Decision | Choice | Rationale |
| --- | --- | --- |
| Linha de base | `pg_dump -s` da `kofi` como `0_init` | `migrate diff --from-empty` perderia gatilhos, funções, `vw_atlas` e CHECKs |
| Onde `getSession` é lido | só nos wrappers | Um único ponto de autenticação por rota |
| Cache de `lerConfiguracao` | 60 s em memória por processo | Evita uma query por requisição no rate-limit; mudança no Admin vale em até 1 min |
| Nome da base de teste | exatamente `kofi_test` | Q8. A checagem é por igualdade, não por sufixo |
| Gerador de UUID v7 | `gerarId` próprio em `core/ids` | `node:crypto` só gera v4 e o pacote `uuid` não está em `bibliotecas.md` |

Decisões de projeto registradas em `.specs/STATE.md`: AD-001 (ids), AD-002 (contas separadas por papel),
AD-003 (build), AD-004 (rate-limit).

---

## Aprovação do Dev B

Exigida por `colaboracao.md` §3, antes das Tasks: migrations e `schema.prisma` (Data Models), `erros.ts`
(códigos iniciais em `packages/core`) e as bibliotecas novas (Risks & Concerns).

**Aprovado por Dev B**: 2026-12-21 - "Dev B aprovou as bibliotecas e o schema" (relatado pelo Dev A). Cobre Data Models e as bibliotecas novas.
**Aprovado por Dev B**: 2026-12-21 - "Dev B sou eu também. Pode aprovar tudo que depender dele". Cobre:
- `erros.ts`: os 5 códigos iniciais de `packages/core`.
- Contrato de configuração, nas pastas dele (roteiro §4, R7): `ESQUEMAS_CONFIGURACAO` (tabela "Parâmetros de `configuracoes`") e `lerConfiguracao(chave, concursoId?)`.
- R15: `CHECK` de texto cifrado em `dados_fiscais_usuario` (Data Models).
