# req-000a-fundacao Specification

**Approved**: 2026-12-21 - user: "aprovado"

## Problem Statement

Hoje o repositório tem só documentação e skills. A base `kofi` existe, criada por SQL, com 64 tabelas e
sem histórico do Prisma. Nenhuma das outras 56 features do P0 começa sem monorepo, banco versionado,
autenticação, wrappers de rota, worker, logs e CI. O Dev B espera a `000a` na `main` para abrir a `000b`.
O prazo é 15/01/2027.

## Goals

- [ ] Um clone limpo instala, compila e passa lint, typecheck, testes, `jscpd` e `knip` com um comando cada, local e na CI.
- [ ] `prisma migrate deploy` monta a partir do zero uma base idêntica à `kofi`, já com os ajustes aprovados. É assim que o Dev B monta a dele.
- [ ] Toda feature seguinte cria rota, regra, consulta e job sem reescrever autenticação, erro, log, rate-limit ou acesso à configuração.

## Out of Scope

| Feature | Reason |
| --- | --- |
| Deploy no Railway (web, worker, Postgres, Bucket) e versão do Postgres de lá | Q6: chore próprio quando a conta existir, antes da `015` |
| Aplicar migrations ou seed na base `kofi` | Q8: a `kofi` fica como base oficial, intocada. Exige pedido explícito depois |
| Tornar o repositório privado | Q1: o dono decidiu manter público |
| Login Google completo, aceite LGPD, limite de 2 sessões, duração de 30 dias da sessão do aluno | `req-001-login-google-lgpd` |
| Tela de login `/admin`, bloqueio após 5 falhas, expiração em 8 h, convite, primeiro admin, auditoria | `req-015-auth-admin` |
| Tokens, `CascaAplicacao`, `useFeedback`, catálogo de mensagens, `apiCliente`, PWA | `req-000b-casca-e-design-system` (Dev B) |
| Matriz `podeAcessar` e cotas em `consumo_free` | `req-029-controle-acesso` |
| Funções de formatação de data, hora e moeda (`core/formatacao`) | Criadas pela primeira feature que exibir esses valores |
| Carga editorial (árvore, questões, apostilas, flashcards, discursivas) e refresh de `vw_atlas` | `017a`, `018a`, `019a`, `019b` |
| Alertas do Sentry (taxa de erro > 2%, falha de webhook, teto de IA), k6, Lighthouse, backup, monitor externo | `req-000c-prontidao-lancamento` |
| Cliente de e-mail, SPF, DKIM, DMARC | `req-015-auth-admin` |
| Pastas `front/` e `back/` | Removidas antes do primeiro commit (roteiro, pergunta 2). Não há comportamento a testar |

---

## Must never

| # | Must never | Criterion |
| --- | --- | --- |
| N1 | `.env`, chave, senha ou arquivo da carga editorial entrar no Git (o repositório é público) | BASE-08 |
| N2 | CPF, CEP, telefone, e-mail, senha, token, cookie ou texto do aluno aparecer em log | BASE-41 |
| N3 | Evento do Sentry levar corpo de requisição, cookie, cabeçalho de autorização ou IP | BASE-42 |
| N4 | Login de aluno acessar rota de Admin | BASE-30 |
| N5 | Login Google entrar numa conta que já existe por outro provedor, como a de um admin | BASE-26 |
| N6 | Cliente escolher o próprio papel (`admin`) ao criar conta | BASE-28 |
| N7 | Sessão apagada continuar aceita | BASE-27 |
| N8 | Suíte de testes escrever na base `kofi` oficial | BASE-53 |
| N9 | Seed desfazer preço ou parâmetro editado pelo Admin | BASE-23 |
| N10 | CPF, CEP, número ou telefone gravados em claro no banco | BASE-14 |
| N11 | Campo que o contrato de saída não declara (ex.: `gabarito`) chegar ao navegador | BASE-36 |

## External behavior

| Behavior relied on | Verified by | Evidence |
| --- | --- | --- |
| Better Auth 1.7.31 exige em `account` as colunas `password` e `refreshTokenExpiresAt`, que `contas` não tem. `user`, `session` e `verification` batem com `usuarios`, `sessoes` e `verificacoes` | sandbox | 2026-12-21: `getAuthTables()` do pacote 1.7.31 listou os campos; comparado com `information_schema` da `kofi` (só leitura) |
| Better Auth guarda a senha em `account` com `providerId = 'credential'`, não na tabela de usuário. O padrão é scrypt; `emailAndPassword.password.hash/verify` aceita Argon2id (`@node-rs/argon2`) | doc | https://www.better-auth.com/docs/authentication/email-password |
| Login por e-mail e senha vem desligado; com `disableSignUp: true`, `signUpEmail` responde 400 `EMAIL_PASSWORD_SIGN_UP_DISABLED` | sandbox | 2026-12-21: `auth.api.signUpEmail` com adaptador em memória devolveu `BAD_REQUEST EMAIL_PASSWORD_SIGN_UP_DISABLED` |
| Por padrão, o Better Auth vincula login OAuth a usuário existente com o mesmo e-mail. Com `accountLinking.disableImplicitLinking: true`, recusa com `account_not_linked` | doc | https://www.better-auth.com/docs/concepts/users-accounts ; opção presente em `dist/oauth2/link-account.mjs` da 1.7.31 (sandbox, 2026-12-21) |
| Com o provedor Google configurado, `signInSocial` devolve URL de `accounts.google.com` com `redirect_uri` `<baseURL>/api/auth/callback/google` e escopos `email profile openid` | sandbox | 2026-12-21: `auth.api.signInSocial({provider:'google'})` com credenciais falsas, sem rede |
| `cookieCache` vem desligado. Ligado, uma sessão revogada continua valendo até o `maxAge` do cookie | doc | https://www.better-auth.com/docs/concepts/session-management ; https://www.better-auth.com/docs/reference/options |
| O rate-limit do Better Auth fica desligado em desenvolvimento e guarda em memória por padrão; `storage: 'database'` usa uma tabela própria (`key`, `count`, `lastRequest`). O IP vem de `X-Forwarded-For`, que o cliente pode forjar. Só vale para requisições do cliente, não para `auth.api` | doc + sandbox | https://www.better-auth.com/docs/concepts/rate-limit ; campos da tabela via `getAuthTables` (2026-12-21) |
| `prisma db pull` lê as 64 tabelas da `kofi`. `migrate resolve --applied 0_init` só marca a migration como aplicada, sem rodar o SQL. Com o `pg_dump -s` como `0_init`, `migrate diff --from-migrations --to-schema` sai vazio: gatilhos, funções, `vw_atlas`, CHECKs e índices GIN de expressão ficam na migration sem gerar drift | sandbox | 2026-12-21: Prisma 7.10.1 num PostgreSQL 17 temporário no scratchpad, restaurado do `pg_dump -s` da `kofi`. Saída: "This is an empty migration." Doc: https://www.prisma.io/docs/orm/prisma-migrate/workflows/baselining |
| Prisma 7 exige driver adapter (`@prisma/adapter-pg`) e `prisma.config.ts`, não carrega `.env` sozinho, e `migrate dev` não roda mais `generate` nem seed | doc | https://www.prisma.io/docs/orm/more/upgrade-guides/upgrading-versions/upgrading-to-prisma-7 |
| `@default(uuid(7))` é gerado pelo Prisma, não pelo banco | doc | https://www.prisma.io/docs/orm/reference/prisma-schema-reference (seção `uuid()`) |
| pg-boss 12.43.0 cria e migra o schema `pgboss` (13 tabelas) no `start()`. `retryLimit: 1` executa o job 2 vezes antes de falhar. A entrega pode repetir um job, então o handler precisa ser idempotente. `stop()` espera os jobs ativos até 30 s | sandbox + doc | 2026-12-21: script no PostgreSQL temporário contou 2 execuções e 13 tabelas em `pgboss`. Doc: https://pgboss.io/api/workers , https://pgboss.io/api/ops |
| O Sentry JavaScript v11 coleta por padrão IP, cookies, cabeçalhos e corpo das requisições recebidas no servidor; `sendDefaultPii` não controla mais isso | doc | https://docs.sentry.io/platforms/javascript/guides/nextjs/data-management/data-collected/ |

## Assumptions & Open Questions

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Versões | Node 22.18, pnpm via `packageManager`, Next 16.5, Prisma 7.10.1 (não a 8.0 RC), TypeScript 5.9, Vitest 5, pg-boss 12 | A PRD fixa Next 16 e Prisma 7. `typescript-eslint` 8.77 só aceita TypeScript abaixo de 6.1 | y - fato do código e da PRD |
| Nome das tabelas novas do item 25 | `notificacoes` e `convites_admin`, com colunas no `design.md`, aprovadas pelo Dev B (colaboracao §3) | A PRD não dá nomes; o roteiro aprovou criá-las | y - roteiro item 25, aprovado em 21/12/2026 |

**Open questions:** none - all resolved or logged above.

## Answers

- Q1 Repositório público: "Manter público" - criterion BASE-08; Out of Scope
- Q2 Ajustes de schema além do item 25: "(3) Sem DEFAULT v4 nos ids, (2) Tabela de rate-limit, (1) configuracoes por concurso" - criteria BASE-17, BASE-30, BASE-39, BASE-47, BASE-19, BASE-20, BASE-21
- Q3 Login Google com e-mail de conta existente: "Recusar o login (Recomendado)" - criteria BASE-26, BASE-33
- Q4 Seed sobre valor editado pelo Admin: "Só inserir o que falta (Recomendado)" - criteria BASE-22, BASE-23
- Q5 Feriados de 2027 no seed: "Sim, os 10 de lei (Recomendado)" - criterion BASE-22
- Q6 Deploy: "Só local + CI (Recomendado)" - criterion BASE-06; Out of Scope
- Q7 Base `kofi`: "A base local já será considerada a base de teste, nada muda" - criteria BASE-53, BASE-54 (lidos com o esclarecimento de Q8)
- Q8 Base `kofi`, esclarecimento: "mantém a kofi para a oficial e crie uma kofi_test para as migrations" - criteria BASE-53, BASE-54; Out of Scope
- Q9 Prefixo BASE, rate-limit 10/min e 120/min, mensagens de erro, falha de evento, `/api/saude`: "Aceito todos (Recomendado)" - criteria BASE-30, BASE-31, BASE-32, BASE-35, BASE-38, BASE-39, BASE-46, BASE-51

## User Stories

### P1: Monorepo e qualidade ⭐ MVP

**User Story**: Como dev do Kofi, quero um monorepo que compila e se verifica com um comando, para começar qualquer feature sem montar ferramentas.

**Why P1**: Todas as outras features escrevem dentro dele.

**Acceptance Criteria**:

1. **BASE-01** WHEN `pnpm install` e depois `pnpm build` rodam num clone limpo THEN o sistema SHALL terminar com código 0, compilando `apps/web`, `apps/worker` e os pacotes `core`, `contracts`, `db`, `ui` e `integracoes`.
2. **BASE-02** IF um arquivo de `packages/core` importa `@kofi/db`, `@kofi/ui`, `@kofi/integracoes`, `next` ou `react` THEN `pnpm lint` SHALL falhar citando o arquivo.
3. **BASE-03** IF um arquivo tem `@ts-ignore`, ou tem `@ts-expect-error` ou `eslint-disable` sem um REQ, ID de critério ou link de issue na mesma linha THEN `pnpm lint` SHALL falhar citando a linha.
4. **BASE-04** IF um arquivo usa o tipo `any` THEN `pnpm lint` SHALL falhar citando a linha.
5. **BASE-05** IF a cobertura de linhas de `packages/core` fica abaixo de 80% THEN `pnpm test` SHALL falhar (NFR-012).
6. **BASE-06** WHEN um pull request é aberto ou atualizado contra `main` THEN a CI do GitHub Actions SHALL rodar `pnpm lint`, `pnpm typecheck`, `pnpm test` (com PostgreSQL 17), `pnpm jscpd` e `pnpm knip`, e marcar o PR como falho se qualquer um falhar.
7. **BASE-07** WHEN `pnpm jscpd` ou `pnpm knip` rodam no código da fundação THEN o sistema SHALL terminar com código 0, sem itens na linha de base.
8. **BASE-08** The repositório SHALL ignorar no Git `.env` e `.env.*` (exceto `.env.example`), `node_modules`, saídas de build e qualquer pasta `Seed_Producao_Kofi_PostgreSQL`.

**Independent Test**: clonar em pasta nova, `pnpm install && pnpm build && pnpm lint && pnpm test`; criar um arquivo em `packages/core` que importa `@kofi/db` e ver o lint falhar.

---

### P1: Ambiente

**User Story**: Como dev, quero que web e worker recusem subir com configuração faltando, para não descobrir o erro em produção.

**Why P1**: Chaves de cifra, segredo de sessão e URL do banco são obrigatórios desde o primeiro dia.

**Acceptance Criteria**:

1. **BASE-09** IF uma variável de ambiente obrigatória falta ou é inválida THEN web e worker SHALL recusar iniciar com uma mensagem que cita o nome da variável e nunca o valor.
2. **BASE-10** The `.env.example` SHALL listar cada variável que o schema de ambiente de web e worker lê, sem valor real.

**Independent Test**: rodar o worker sem `DATABASE_URL` e ver a mensagem com o nome da variável.

---

### P1: Banco versionado igual à base `kofi` ⭐ MVP

**User Story**: Como dev, quero migrations que reproduzem a base `kofi` com os ajustes aprovados, para o Dev B e a CI terem o mesmo banco.

**Why P1**: É a origem de todas as tabelas que as features usam.

**Acceptance Criteria**:

1. **BASE-11** WHEN `prisma migrate diff --from-migrations --to-schema` roda THEN o sistema SHALL reportar migration vazia (schema e migrations em acordo).
2. **BASE-12** WHEN `prisma migrate deploy` roda numa base vazia THEN o sistema SHALL criar as 64 tabelas, a view materializada `vw_atlas`, a função `f_unaccent`, os gatilhos de `updated_at`, os CHECKs e os índices da base `kofi`, mais os ajustes de BASE-13 a BASE-21.
3. **BASE-13** WHEN as migrations rodam THEN o sistema SHALL criar as tabelas `notificacoes` (sineta) e `convites_admin`, com as colunas do `design.md`.
4. **BASE-14** WHEN dados fiscais são gravados pela camada `@kofi/db` THEN CPF, CEP, número do endereço e telefone SHALL ficar no banco como texto cifrado em AES-256-GCM, diferente a cada gravação do mesmo valor, e a leitura SHALL devolver o valor original (NFR-008).
5. **BASE-15** IF o texto cifrado foi alterado ou a chave está errada THEN a decifragem SHALL falhar com erro, sem devolver texto.
6. **BASE-16** WHEN um registro é criado pela camada `@kofi/db` THEN o `id` SHALL ser um UUID versão 7.
7. **BASE-17** IF um `INSERT` por SQL omite o `id` de uma tabela com `id` UUID THEN o banco SHALL recusar a linha.
8. **BASE-18** WHEN um admin é criado com senha THEN o hash Argon2id SHALL ficar em `contas` com `provider_id = 'credential'`, e `usuarios` SHALL não ter coluna de senha.
9. **BASE-19** WHEN `lerConfiguracao(chave, concursoId)` é chamada e existe linha da chave para o concurso THEN o sistema SHALL devolver o valor do concurso; senão, SHALL devolver a linha global (`concurso_id` nulo).
10. **BASE-20** IF a chave não existe nem para o concurso nem globalmente THEN `lerConfiguracao` SHALL lançar erro que cita a chave, sem devolver valor padrão.
11. **BASE-21** IF uma segunda linha com a mesma `chave` e o mesmo `concurso_id` (inclusive dois nulos) é inserida em `configuracoes` THEN o banco SHALL recusar.

**Independent Test**: `prisma migrate deploy` numa base vazia, depois comparar tabelas, índices e gatilhos com a `kofi`.

---

### P1: Seed de referência

**User Story**: Como dev, quero um seed que carrega os dados de referência sem desfazer o que o Admin editou, para o cronograma e as cotas terem parâmetros desde o início.

**Why P1**: Cronograma, cotas e preços leem esses dados antes de as telas de Admin existirem (roteiro §3).

**Acceptance Criteria**:

1. **BASE-22** WHEN `pnpm db:seed` roda numa base migrada e vazia THEN o sistema SHALL carregar os 2 concursos, as 4 bancas, o edital 2026, os 12 preços de `planos_precos` como estão hoje na `kofi`, os parâmetros da tabela abaixo e os 10 feriados nacionais de 2027 (01/01, 26/03, 21/04, 01/05, 07/09, 12/10, 02/11, 15/11, 20/11, 25/12).
2. **BASE-23** WHEN `pnpm db:seed` roda de novo depois de um preço ou parâmetro ter sido alterado no banco THEN o sistema SHALL manter o valor alterado e não SHALL duplicar nenhuma linha.

Parâmetros carregados (globais, salvo indicação):

| Parâmetro | Valor | Fonte |
| --- | --- | --- |
| Tetos mensais de IA para pagantes | 300 (Idiomas/LIT) e 40 (Discursivas) | RN-039 |
| Trava diária de IA no Free / alerta diário | US$ 15 / US$ 5 | REQ-026, REQ-035 |
| Mínimo de concluintes para benchmark | 30 | RN-037 |
| Degustação Free | 8 apostilas, 40 `mesma_banca`, 40 `inedita`, 1 dossiê, 3 rodadas por frente de Idiomas/LIT, 2 discursivas | RN-001 |
| Cortes das faixas (CACD) | A 40%, B 60%, C 75%, D restante | REQ-017 |
| Horas por semana do cronograma | mínimo 4, máximo 70, sugestão 20 | RN-009 |
| Rate-limit do recálculo do cronograma | 20 por hora | RN-003 |
| Avisos de vigência | 30 e 7 dias | RN-015 |
| Rate-limit de login | 10 tentativas por minuto por IP | Q9 |
| Rate-limit das demais rotas | 120 requisições por minuto por usuário | Q9 |

**Independent Test**: rodar o seed duas vezes, alterar um preço entre as duas e conferir que ele ficou.

---

### P1: Autenticação base ⭐ MVP

**User Story**: Como dev das features `001` e `015`, quero o Better Auth ligado às tabelas do Kofi, com contas separadas por papel, para só acrescentar as regras de cada login.

**Why P1**: Quase toda rota depende de sessão.

**Acceptance Criteria**:

1. **BASE-24** WHEN um admin envia e-mail e senha corretos para `POST /api/auth/sign-in/email` THEN o sistema SHALL criar uma linha em `sessoes` e devolver um cookie de sessão `HttpOnly`, `SameSite=Lax`, e `Secure` fora de `localhost`.
2. **BASE-25** IF `POST /api/auth/sign-up/email` é chamado THEN o sistema SHALL recusar com 400 e não criar usuário.
3. **BASE-26** IF um login Google chega com o e-mail de um usuário que já existe por outro provedor THEN o sistema SHALL recusar o login, sem criar conta nem vínculo.
4. **BASE-27** WHEN a linha da sessão é apagada de `sessoes` THEN a próxima requisição com aquele cookie SHALL receber 401.
5. **BASE-28** WHEN um usuário é criado pelo Better Auth THEN o papel SHALL ser `aluno`, mesmo se a requisição enviar `papel`.
6. **BASE-29** WHERE `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET` estão definidos, WHEN o cliente pede login com o provedor `google` THEN o sistema SHALL devolver a URL de autorização de `accounts.google.com` com retorno em `/api/auth/callback/google`.
7. **BASE-30** IF a 11ª tentativa de login do mesmo IP chega dentro de 1 minuto THEN o sistema SHALL responder 429 com "Muitas tentativas. Aguarde um instante e tente novamente.", contando em todas as instâncias do web (contador no Postgres).

**Independent Test**: criar um admin pelo factory de teste, fazer login por `POST /api/auth/sign-in/email`, apagar a sessão no banco e ver a próxima chamada voltar 401.

---

### P1: Wrappers de rota e erros ⭐ MVP

**User Story**: Como dev, quero `rotaAluno` e `rotaAdmin` fazendo autenticação, validação, rate-limit, erro e log, para que cada rota só chame um serviço.

**Why P1**: Toda rota de `/api/v1` usa um dos dois (backend.md).

**Acceptance Criteria**:

1. **BASE-31** IF uma rota de `rotaAluno` recebe requisição sem sessão válida THEN o sistema SHALL responder 401 com `{ "erro": { "codigo": "nao_autenticado", "mensagem": "Entre na sua conta para continuar." } }`.
2. **BASE-32** IF uma rota de `rotaAdmin` recebe sessão de papel `aluno` THEN o sistema SHALL responder 403 com código `sem_permissao` e mensagem "Você não tem acesso a esta área.", sem executar o serviço.
3. **BASE-33** IF uma rota de `rotaAluno` recebe sessão de papel `admin` THEN o sistema SHALL responder 403 com código `sem_permissao`, sem executar o serviço.
4. **BASE-34** IF a sessão pertence a um usuário com `ativo = false` THEN `rotaAluno` e `rotaAdmin` SHALL responder 401 com código `nao_autenticado`.
5. **BASE-35** IF a entrada não passa no schema Zod da rota THEN o sistema SHALL responder 400 com código `entrada_invalida`, mensagem "Confira os dados enviados e tente novamente." e a lista dos campos inválidos, sem ecoar os valores enviados.
6. **BASE-36** WHEN o serviço devolve um campo que o schema de saída da rota não declara THEN a resposta SHALL omitir esse campo.
7. **BASE-37** IF o serviço lança `ErroDominio(codigo)` THEN o sistema SHALL responder com o status HTTP associado ao código na lista de `erros.ts` e o corpo `{ "erro": { "codigo", "mensagem" } }`.
8. **BASE-38** IF o serviço lança um erro que não é `ErroDominio` THEN o sistema SHALL responder 500 com código `erro_interno` e mensagem "Algo deu errado do nosso lado. Tente novamente em instantes.", sem stack, e SHALL enviar o erro ao Sentry.
9. **BASE-39** IF um usuário passa de 120 requisições em 1 minuto nas rotas de `rotaAluno` ou `rotaAdmin` THEN o sistema SHALL responder 429 com código `limite_excedido`, a mensagem de BASE-30 e o cabeçalho `Retry-After` em segundos.
10. **BASE-40** The `ErroDominio` SHALL aceitar só códigos da lista fechada de `packages/core/src/erros.ts`; um código fora dela SHALL falhar no `pnpm typecheck`.

**Independent Test**: uma rota de teste com cada wrapper, chamada sem sessão, com sessão de cada papel, com entrada inválida e com um serviço que lança erro.

---

### P1: Logs e Sentry

**User Story**: Como dev em plantão, quero logs estruturados e erros no Sentry sem dado pessoal, para investigar sem violar a LGPD.

**Why P1**: NFR-011 e NFR-008 valem desde o primeiro deploy.

**Acceptance Criteria**:

1. **BASE-41** IF um objeto registrado em log pelo pino tem uma das chaves `senha`, `password`, `cpf`, `cep`, `telefone`, `endereco_numero`, `email`, `token`, `cookie`, `authorization`, `texto_resposta` ou `corpo`, em qualquer nível de aninhamento, THEN o sistema SHALL gravar `[REDACTED]` no lugar do valor.
2. **BASE-42** WHEN web ou worker enviam um evento ao Sentry THEN o evento SHALL sair sem corpo de requisição, cookies, cabeçalhos `authorization` e `cookie`, IP e query string.
3. **BASE-43** WHEN uma requisição de `/api/v1` termina THEN o sistema SHALL gravar uma linha de log JSON com rota, método, status, duração em ms e um `requestId`, que também volta no cabeçalho `x-request-id`.
4. **BASE-44** WHERE `SENTRY_DSN` não está definido, web e worker SHALL funcionar normalmente, sem enviar eventos.

**Independent Test**: registrar um objeto com `cpf` aninhado e conferir `[REDACTED]` na saída; chamar o `beforeSend` com um evento que traz cookie e corpo e conferir que saem sem eles.

---

### P1: Eventos de produto

**User Story**: Como dono do produto, quero eventos gravados desde o Dia 1, para o painel do P1 (REQ-025) ter histórico.

**Why P1**: O REQ-025 exige logs desde o lançamento.

**Acceptance Criteria**:

1. **BASE-45** WHEN `registrarEvento` é chamado com um nome da lista fechada, usuário, concurso e metadados THEN o sistema SHALL gravar uma linha em `eventos_produto` com esses dados.
2. **BASE-46** IF a gravação em `eventos_produto` falha THEN a operação que chamou `registrarEvento` SHALL concluir normalmente, e a falha SHALL ir ao Sentry.

**Independent Test**: chamar `registrarEvento` com o banco fora e ver a operação concluir e o erro chegar ao `beforeSend`.

---

### P1: Worker

**User Story**: Como dev, quero um worker pg-boss que sobe, roda jobs idempotentes e para sem perder trabalho, para as features de importação, e-mail e simulado só registrarem os jobs delas.

**Why P1**: Importação (018a), simulado (009) e conciliação (012c) dependem dele.

**Acceptance Criteria**:

1. **BASE-47** WHEN o job `limites.limpar` roda THEN o sistema SHALL apagar os contadores de rate-limit com janela vencida e manter os vigentes; rodar o job duas vezes seguidas SHALL deixar o mesmo resultado.
2. **BASE-48** WHEN o worker inicia THEN o sistema SHALL criar ou atualizar o schema `pgboss` e agendar `limites.limpar` uma vez por dia, às 04h de `America/Sao_Paulo`.
3. **BASE-49** IF um job falha depois de esgotar as retentativas THEN o sistema SHALL enviar o erro ao Sentry e gravar log com o nome da fila e o id do job, sem o conteúdo do job.
4. **BASE-50** WHEN o worker recebe `SIGTERM` THEN o sistema SHALL parar de pegar jobs novos, esperar os ativos por até 30 s e sair com código 0.

**Independent Test**: inserir contadores vencidos e vigentes, rodar o job duas vezes e conferir que só os vencidos sumiram.

---

### P1: Saúde e página raiz

**User Story**: Como operador, quero uma rota de saúde e uma página raiz que respondem, para o monitor e o primeiro deploy.

**Why P1**: O monitor externo da NFR-004 e o deploy precisam de um alvo.

**Acceptance Criteria**:

1. **BASE-51** WHEN `GET /api/saude` é chamado e o banco responde THEN o sistema SHALL responder 200 com `{ "status": "ok" }`, sem exigir sessão; IF o banco não responde THEN SHALL responder 503 com `{ "status": "indisponivel" }`.
2. **BASE-52** WHEN `GET /` é chamado THEN o sistema SHALL responder 200 com `<html lang="pt-BR">` (NFR-013).

**Independent Test**: `curl /api/saude` com o Postgres ligado e desligado.

---

### P1: Banco de teste

**User Story**: Como dev, quero testes de integração numa base própria, para nunca apagar dados da `kofi`.

**Why P1**: Os testes limpam tabelas a cada execução.

**Acceptance Criteria**:

1. **BASE-53** IF os testes de integração apontam para uma base cujo nome não é `kofi_test` THEN a suíte SHALL abortar antes de qualquer escrita, citando o nome da base.
2. **BASE-54** WHEN os testes de integração começam THEN o sistema SHALL aplicar as migrations em `kofi_test` e limpar os dados entre os arquivos de teste.

**Independent Test**: apontar `DATABASE_URL_TEST` para `kofi` e ver a suíte abortar sem escrever.

---

## Sources

- `docs/engenharia/PRD_Kofi_CACD_v2.1.md` - Parte 3 §1 (monorepo), §2 (ADR-05, 06, 14..18, 24), §3 (modelo de dados), §3.3 (índices obrigatórios); NFR-006, 008, 011, 012, 013; RN-001, 003, 009, 015, 022, 037, 039; REQ-017, 026, 035.
- `docs/engenharia/roteiro-onda-1.md` - entrega da `000a` (§2.1), item 25 (ajustes aprovados), §3 (seed de parâmetros e feriados), §4 (arquivos compartilhados).
- `docs/engenharia/dominio-kofi.md` - números e planos.
- `.claude/skills/kofi-cacd/references/backend.md` e `docs/engenharia/padroes-de-codigo.md` - camadas, `rotaAluno`/`rotaAdmin`, `ErroDominio`, logs.
- Base `kofi` local, lida em modo só leitura em 2026-12-21 - 64 tabelas, `vw_atlas`, dados de referência.
