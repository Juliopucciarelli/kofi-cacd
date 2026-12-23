# req-001-login-google-lgpd Design

**Spec**: `.specs/features/req-001-login-google-lgpd/spec.md`
**Status**: Approved
**Reviewed**: review.md

---

## Architecture Overview

O login do aluno é o fluxo OAuth do Better Auth, já ligado na req-000a. As regras do Kofi entram por três pontos de extensão do próprio Better Auth, escolhidos pelo dono ("Hooks de banco do Better Auth (Recommended)"):

- **Opções do Better Auth**: `overrideUserInfoOnSignIn` no Google (AUTH-05), `mapProfileToUser` (nome padrão, AUTH-11) e `user.validateUserInfo` (recusa do e-mail não verificado no cadastro e em todo login, AUTH-06).
- **`databaseHooks`**: criação de usuário (aceite, evento), atualização de usuário (e-mail que já é de outro usuário), criação de sessão (aluno desativado, limite de 2) e gravação da conta Google (os tokens não são guardados).
- **Leitura da sessão**: `obterSessaoValida` passa a tratar a sessão marcada `revogada_por_limite` como nenhuma, e o proxy usa o motivo para mostrar o aviso.

Nenhuma migration: `termos_versao_aceita`, `termos_aceito_em` e `sessoes.revogada_por_limite` já existem no schema (req-000a).

```mermaid
sequenceDiagram
    participant N as Navegador
    participant P as Página /
    participant BA as Better Auth (/api/auth)
    participant G as Google
    participant H as databaseHooks (servidor/auth/regras-aluno)
    participant DB as Postgres

    N->>P: abre /
    P-->>N: botão + aviso legal (+ aviso de ?error ou ?motivo)
    N->>BA: POST /sign-in/social {google, callbackURL:/inicio, errorCallbackURL:/}
    BA-->>N: { url } → accounts.google.com (openid email profile)
    N->>G: autoriza
    G-->>BA: GET /callback/google?code&state
    BA->>G: troca o code, lê o ID token
    BA->>BA: mapProfileToUser (nome padrão)
    BA->>H: validateUserInfo (email_verified do Google? cadastro e login)
    alt sub novo
        BA->>H: user.create.before (aceite 1.1)
        BA->>DB: usuário + conta (uma transação; account.create.before tira os tokens)
        BA->>H: user.create.after → evento conta_criada
    else sub existente
        BA->>DB: atualiza nome, e-mail, foto (overrideUserInfoOnSignIn)
    end
    BA->>H: session.create.before (ativo?)
    BA->>DB: insere sessão (30 dias fixos)
    BA->>H: session.create.after → aplicarLimiteSessoesAluno (lock no aluno)
    BA-->>N: 302 /inicio (ou 302 /?error=<código> em qualquer recusa)
```

Aparelho derrubado (AUTH-14):

```mermaid
flowchart LR
    A[Página da área do aluno] --> B[proxy → acessoDaArea]
    B --> C[lerSessao]
    C -->|sessão com revogada_por_limite| D[apaga a sessão] --> E[302 /?motivo=sessao_outro_dispositivo]
    C -->|sem sessão| F[302 /]
    C -->|válida| G[segue]
    H[/api/v1 rotaAluno/] --> I[lerSessao] -->|revogada| J[401 sessao_outro_dispositivo] --> K[apiCliente → /?motivo=sessao_outro_dispositivo]
```

---

## Code Reuse Analysis

Procurado em `packages/core`, `packages/db/src/consultas`, `packages/ui`, `apps/web/servidor`, `apps/web/cliente` e `apps/web/app` por: sessão, login, google, termos, aceite, evento, aviso, motivo, sair, rodapé, documento.

### Existing Components to Leverage

| Component | Location | How to Use |
| --- | --- | --- |
| `criarAuth` | `apps/web/servidor/auth/auth.ts` | Estender: adaptador com transação, prazo da sessão, campos extras, opções do Google, `databaseHooks`, `onAPIError.errorURL` |
| `antesDoLogin` | `apps/web/servidor/auth/regras-login.ts` | Estender: com sessão revogada, recusa com 401 toda rota `/api/auth/*`, exceto a lista liberada (ver "Rotas do Better Auth com sessão revogada") |
| `rota.ts` (`rotaAluno`, `rotaAdmin`) | `apps/web/servidor/rotas/rota.ts` | Estender: sessão revogada responde 401 `sessao_outro_dispositivo` em vez de `nao_autenticado` |
| `apiCliente` | `apps/web/cliente/api-cliente.ts` | Estender: 401 navega para `/?motivo=<código>` com o código recebido (`nao_autenticado` ou `sessao_outro_dispositivo`) |
| `CODIGOS_ERRO` | `packages/core/src/erros.ts` | Acrescentar `sessao_outro_dispositivo` (401, texto literal da PRD); catálogo e fixtures de CASCA-32 acompanham |
| `obterSessaoValida` | `apps/web/servidor/auth/sessao-valida.ts` | Estender: sessão revogada vale como nenhuma; nova `lerSessao` devolve o motivo |
| `acessoDaArea` | `apps/web/servidor/acesso/decidir-acesso-pagina.ts` | Estender: aluno sem sessão por revogação vai para `/?motivo=sessao_outro_dispositivo` |
| `ROTAS_PUBLICAS` | `apps/web/navegacao/disponibilidade.ts` | Acrescentar `/termos`, `/privacidade`, `/reembolso` |
| `apagarSessao` | `packages/db/src/consultas/login-admin.ts` | Reutilizar para apagar a sessão revogada depois de ler o motivo |
| `registrarEvento` | `apps/web/servidor/eventos/` | Reutilizar para `conta_criada` com `origem: 'google'` (AUTH-04) |
| `apiCliente` + `sair` | `apps/web/cliente/api-cliente.ts`, `cliente/sessao.ts` | Mesmo padrão para `entrarComGoogle` (POST em `/api/auth/sign-in/social`) |
| `useSair` / "Sair" da casca | `apps/web/cliente/use-sair.ts` | Já cumpre AUTH-17; ganha só o teste com o ID |
| `AvisoDoMotivo` | `apps/web/app/_publico/aviso-do-motivo.tsx` | Reutilizar sem mudança para `?motivo=sessao_outro_dispositivo` (a chave entra no catálogo) |
| `MENSAGENS` | `packages/ui/src/mensagens/catalogo.ts` | Acrescentar as 4 chaves de aviso da entrada |
| `Aviso`, `Botao` e tokens | `packages/ui` | Página `/` e páginas jurídicas |
| `CHAVES_SENSIVEIS` | `packages/integracoes/src/observabilidade/chaves-sensiveis.ts` | Acrescentar os nomes dos tokens OAuth (AUTH-21) |
| Teste com Google simulado | `apps/web/servidor/auth/auth.integration.test.ts` (`loginGoogle`, fetch interceptado) | Extrair para um helper de teste e reutilizar nos testes AUTH |

### Integration Points

| System | Integration Method |
| --- | --- |
| Better Auth 1.7.31 | Opções e `databaseHooks` documentados (spec `## External behavior`) |
| Google OAuth | Só pelo provedor do Better Auth; nenhum cliente HTTP próprio |
| Postgres | `usuarios`, `contas`, `sessoes`, `eventos_produto`; sem migration |

---

## Components

### Constantes e regra pura do login do aluno

- **Purpose**: Valores e regra sem banco do login do aluno.
- **Location**: `packages/core/src/constantes.ts` e `packages/core/src/auth/login-aluno.ts` (exportado no `index.ts`)
- **Interfaces**:
  - `TERMOS_VERSAO_ATUAL = '1.1'`, `SESSAO_ALUNO_VALIDADE_SEG = 30 * 24 * 3600`, `MAX_SESSOES_ALUNO = 2`
  - `nomePadraoDoEmail(email: string): string`: a parte antes do `@` (AUTH-11)
  - `chaveDoAvisoDeEntrada(busca: { error?: string }): 'login_email_nao_verificado' | 'login_conta_desativada' | 'login_falhou' | null`: `email_nao_verificado` e `email_not_verified` → e-mail; `conta_desativada` → desativada; qualquer outro valor → `login_falhou`; ausente → `null`. O valor recebido nunca é mostrado.
- **Dependencies**: nenhuma
- **Reuses**: o padrão de `constantes.ts`

### Regras do cadastro e da sessão do aluno (databaseHooks)

- **Purpose**: As regras do Kofi dentro do fluxo OAuth.
- **Location**: `apps/web/servidor/auth/regras-aluno.ts`
- **Interfaces**:
  - `validarDadosDoGoogle(dados)` (passada a `user.validateUserInfo`): `dados.user.emailVerified !== true` → `{ error: 'email_nao_verificado' }` (AUTH-06); no login seguinte (`source.action === 'sign-in'`), e-mail que já é de outro usuário (`emailDeOutroUsuario(email, dados.user.id)`) → `{ error: 'login_falhou' }` (AUTH-07). O Better Auth chama essa função no cadastro (`create-user`) e em todo login de conta existente (`sign-in`), com o valor que o Google devolveu (`link-account.mjs:227-238`, `internal-adapter.mjs:195`). O erro vira `APIError` 403 com esse código (`utils/validate-user-info.mjs`), e o callback redireciona para `/?error=email_nao_verificado`.
  - E os `databaseHooks` abaixo. O Better Auth só aproveita o retorno de um hook `before` no formato `{ data }` e faz `{ ...dados, ...result.data }` (`db/with-hooks.mjs:17-22` e `:54-59`). Por isso cada hook devolve só as chaves que muda, sempre dentro de `data`:
  - `user.create.before()` → `{ data: { termosVersaoAceita: TERMOS_VERSAO_ATUAL, termosAceitoEm: new Date() } }` (AUTH-03). O papel não é tocado (o banco põe `aluno`).
  - `user.create.after(usuario)`: `registrarEvento('conta_criada', { usuarioId, metadados: { origem: 'google' } })` (AUTH-04). Roda depois do commit; `registrarEvento` já engole e registra a própria falha.
  - E-mail do Google trocado para o de outro usuário: a checagem fica em `validarDadosDoGoogle`, e não em `user.update.before`. Sem ela, o `UNIQUE` do e-mail viraria 500 no callback. Mudou na S3: o `user.update.before` recebe só os dados, sem o id do usuário (`db/with-hooks.mjs`, `updateWithHooks` chama `toRun(data, context)`), e não distingue o e-mail do próprio aluno do de outro; o `validateUserInfo` do login seguinte recebe o `id` e o e-mail novo antes do update (`link-account.mjs:228`, update em `:282`).
  - `session.create.before(sessao)`: usuário com `ativo = false` → `APIError` com `code: 'conta_desativada'` (AUTH-08).
  - `session.create.after(sessao)`: `aplicarLimiteSessoesAluno(sessao.userId, new Date(), MAX_SESSOES_ALUNO)` (AUTH-14, AUTH-15, AUTH-16). Se a consulta falhar: `apagarSessao(sessao.id)` e `APIError` com `code: 'login_falhou'`, para nunca sobrar uma 3ª sessão válida.
  - `account.create.before()` e `account.update.before()` → `{ data: { accessToken: null, refreshToken: null, idToken: null } }` ("Não guardar (Recommended)"; AUTH-21).
  - Os hooks que consultam o banco (`session.create.before`, e na S5 `session.create.after`) convertem erro inesperado (o que não é `APIError`) em `APIError` com `code: 'login_falhou'`, por um único envoltório `comoErroDeLogin`; o `validateUserInfo` já recusa sozinho quando lança (`validation_failed`). Assim o callback sempre redireciona para `/?error=` em vez de responder 500 (`api/routes/callback.mjs:163-166`).
- **Dependencies**: `@kofi/core`, `@kofi/db`, `registrarEvento`
- **Reuses**: o padrão de `regras-login.ts` (`APIError` com código do Kofi)

O cadastro por e-mail e senha está desligado (`disableSignUp: true`) e os admins nascem por Prisma (`criarAdmin`). Por isso, todo usuário que passa por `user.create` é um aluno vindo do Google. Um teste garante isso: com `disableSignUp`, `/sign-up/email` continua recusado.

### Limite de sessões e leitura do ativo

- **Purpose**: As consultas, sem regra de negócio.
- **Location**: `packages/db/src/consultas/sessoes-aluno.ts` (exportado no `index.ts`)
- **Interfaces**:
  - `aplicarLimiteSessoesAluno(usuarioId: string, agora: Date, maximo: number): Promise<number>`: numa transação, `SELECT ... FROM usuarios WHERE id = $1 AND papel = 'aluno' FOR UPDATE` (admin: nada a fazer); depois marca `revogada_por_limite = true` nas sessões do aluno não revogadas e com `expires_at > agora`, a partir da 3ª mais recente (`ORDER BY created_at DESC, id DESC OFFSET maximo`). Devolve quantas marcou.
  - `buscarAtivoDoUsuario(usuarioId: string): Promise<boolean | null>`
  - `emailDeOutroUsuario(email: string, usuarioId: string): Promise<boolean>`
  - `sessaoRevogadaPorLimite(token: string): Promise<boolean>`: usada por `antesDoLogin`
- **Reuses**: o estilo de `login-admin.ts` (SQL com `$queryRaw` quando precisa de lock)

### Configuração do Better Auth

- **Location**: `apps/web/servidor/auth/auth.ts`
- **Mudanças**:
  - `prismaAdapter(obterPrisma(), { provider: 'postgresql', transaction: true })`: sem isso, o `runWithTransaction` do Better Auth não abre transação, e usuário e conta podem ficar gravados pela metade (AUTH-22).
  - `session.expiresIn = SESSAO_ALUNO_VALIDADE_SEG`, `session.disableSessionRefresh = true` (AUTH-12); `session.additionalFields.revogadaPorLimite` (`fieldName: 'revogada_por_limite'`, `input: false`).
  - `user.additionalFields.termosVersaoAceita: { type: 'string', fieldName: 'termos_versao_aceita', input: false, required: false }` e `termosAceitoEm: { type: 'date', fieldName: 'termos_aceito_em', input: false, required: false }`, para o adaptador gravar o que o hook devolve nas colunas certas.
  - `user.validateUserInfo: validarDadosDoGoogle`.
  - `socialProviders.google`: `overrideUserInfoOnSignIn: true` e `mapProfileToUser: (perfil) => ({ name: perfil.name?.trim() || nomePadraoDoEmail(perfil.email) })`.
  - `onAPIError.errorURL = `${BETTER_AUTH_URL}/``: os erros do callback que acontecem antes de ler o `errorCallbackURL` do state (state ausente ou inválido, falha na consulta ao banco) também voltam para `/` (AUTH-09).
  - `databaseHooks` de `regras-aluno.ts`.

### Rotas do Better Auth com sessão revogada

- **Location**: `antesDoLogin` em `apps/web/servidor/auth/regras-login.ts`
- **Regra**: quando o cookie aponta para uma sessão com `revogada_por_limite`, toda rota `/api/auth/*` responde 401 (`sessao_outro_dispositivo`), **exceto**: `/get-session` (o `getSession` do servidor, que `lerSessao` usa para ler o motivo), as que começam por `/sign-in/` e `/callback/` (o aparelho derrubado precisa conseguir entrar de novo), `/sign-out` e `/error`. Negar por padrão fecha `/update-user`, `/list-sessions`, `/revoke-*`, `/list-accounts` e qualquer rota que uma versão nova trouxer.

### Sessão válida e motivo

- **Location**: `apps/web/servidor/auth/sessao-valida.ts`
- **Interfaces**:
  - `lerSessao(headers: Headers): Promise<{ tipo: 'valida'; sessao: SessaoKofi } | { tipo: 'nenhuma'; motivo: 'sessao_outro_dispositivo' | null }>`: sessão revogada → `apagarSessao(id)` e motivo; inativo ou ausente → motivo `null`.
  - `obterSessaoValida(headers)`: mesma assinatura, agora em cima de `lerSessao`.
- **Todo leitor entrega o motivo antes de a sessão sumir**, porque `lerSessao` a apaga na primeira leitura:
  - páginas da área do aluno (`acessoDaArea`, proxy e layout): redirecionam para `/?motivo=sessao_outro_dispositivo` (o tipo `Redirecionar` ganha esse destino);
  - `/api/v1` (`rotaAluno`/`rotaAdmin`, que passam a chamar `lerSessao`): respondem 401 com `sessao_outro_dispositivo`, e o `apiCliente` navega para `/?motivo=sessao_outro_dispositivo`;
  - página `/` aberta direto: o proxy chama `lerSessao` e redireciona para `/?motivo=sessao_outro_dispositivo` quando o motivo vem dela.
  Daí em diante o motivo viaja na URL, e `AvisoDoMotivo` o mostra.

### Página de entrada `/`

- **Location**: `apps/web/app/page.tsx` (Server Component), `apps/web/app/_publico/botao-google.tsx` (client), `apps/web/app/_publico/rodape-juridico.tsx`
- **Comportamento**: a página é síncrona e não lê a sessão. O proxy (`decidirAcessoPagina`) trata `/` à parte: com sessão válida, redireciona pelo papel (`/inicio` ou `/admin`; AUTH-10); com a sessão revogada, para `/?motivo=sessao_outro_dispositivo` (S5). Sem sessão: título, subtítulo, `BotaoGoogle`, aviso legal com os dois links, `RodapeJuridico` (AUTH-01); `AvisoDoMotivo` como hoje; o aviso de `sessao_outro_dispositivo` quando o motivo vem de `lerSessao`; e `Aviso` com `MENSAGENS[chaveDoAvisoDeEntrada(searchParams)]` quando houver `?error`.
- `BotaoGoogle` chama `entrarComGoogle()` (`apps/web/cliente/sessao.ts`): `apiCliente('/api/auth/sign-in/social', { metodo: 'POST', corpo: { provider: 'google', callbackURL: '/inicio', errorCallbackURL: '/' } })` e navega para a `url` devolvida (AUTH-02). Enquanto envia, o botão fica desabilitado; uma falha mostra o erro do catálogo por `useFeedback`.

### Páginas jurídicas

- **Location**: `apps/web/app/(publico)/{termos,privacidade,reembolso}/page.tsx`, `apps/web/app/(publico)/_textos/{termos,privacidade,reembolso}.ts`, `apps/web/app/(publico)/_componentes/documento-juridico.tsx` (o grupo `(publico)` é o lugar das páginas sem login em `frontend.md`)
- **Conteúdo**: cada `_textos/*.ts` exporta o documento como uma lista de blocos (`titulo`, `subtitulo`, `paragrafo`, `item`, `tabela`), transcrita do `.docx` v1.1 uma única vez. `DocumentoJuridico` renderiza os blocos com os componentes de texto do design system, e a página traz o link para `/` e o `RodapeJuridico` (AUTH-20).
- **Texto como está**: os `.docx` v1.1 trazem, como texto, crases em volta de `koficacd@gmail.com` e asteriscos soltos em dois itens dos Termos (5.2 e 6.4), restos de Markdown. A página os mostra como estão, palavra por palavra. Para tirá-los, corrige-se o `.docx` e o `_textos/*.ts` juntos; o teste compara os dois. Os blocos foram gerados do `.docx` por script (S6), não digitados.
- **Prova de AUTH-19**: o teste extrai o texto de `word/document.xml` de cada `.docx` em `docs/engenharia/Documentos_Juridicos_Kofi/` (um leitor de zip mínimo com `node:zlib`, só no teste) e compara, parágrafo por parágrafo, com o texto renderizado. Assim, uma divergência entre o `.docx` e a página quebra o teste.

### Catálogo e redação de logs

- `AVISOS_DE_ENTRADA`, catálogo próprio no mesmo `catalogo.ts` (como `SUCESSOS`), traz `login_email_nao_verificado`, `login_conta_desativada` e `login_falhou` (aviso), com os textos aprovados (spec `## Answers`, "Textos"). Mudou na S3: em `MENSAGENS` eles quebrariam CASCA-32, que exige ali só os códigos de `CODIGOS_ERRO`. `MENSAGENS` ganha `sessao_outro_dispositivo` vindo de `CODIGOS_ERRO` (`daApi`), com o texto literal da PRD.
- `CHAVES_SENSIVEIS` ganha `access_token`, `refresh_token`, `id_token`, `accesstoken`, `refreshtoken` e `idtoken` (a comparação já é em minúsculas).

---

## Data Models

Sem tabela nem coluna nova. Campos usados:

```typescript
// usuarios (Better Auth: user)
termos_versao_aceita: string | null   // '1.1' no cadastro (additionalField termosVersaoAceita)
termos_aceito_em: Date | null         // agora, no cadastro (additionalField termosAceitoEm)
// sessoes (Better Auth: session)
expires_at: Date                      // criação + 30 dias, nunca renovado
revogada_por_limite: boolean          // additionalField revogadaPorLimite
// contas (Better Auth: account), provider_id = 'google'
account_id: string                    // sub do Google
access_token / refresh_token / id_token: null  // nunca gravados
```

---

## Error Handling

- Toda recusa do callback vira `302 /?error=<código>`: `validateUserInfo` e os hooks lançam `APIError` com `code` (erros inesperados passam por `comoErroDeLogin`), e o Better Auth redireciona para o `errorCallbackURL` (ou para `onAPIError.errorURL`, quando o state não existe). A página mapeia o código com `chaveDoAvisoDeEntrada`; qualquer código desconhecido cai em `login_falhou`.
- Ordem no cadastro: `validateUserInfo` (e-mail) → `user.create.before` (aceite) → usuário e conta na mesma transação → `session.create.before` → sessão → `session.create.after` (limite, que apaga a sessão nova se falhar). Uma recusa antes da sessão não deixa nada gravado; o evento `conta_criada` só sai depois do commit.
- Conta existente: `validateUserInfo` roda antes de atualizar o usuário e de criar a sessão, com o `email_verified` que o Google devolveu.
- Falha que nenhum hook do Kofi alcança (um erro interno do Better Auth fora dos hooks) continua podendo responder 500; a página de erro do Next mostra o estado de erro padrão.

---

## Must never

| # | Mechanism |
| --- | --- |
| N1 | Vínculo de contas desligado (AD-002, BASE-26): um e-mail que já existe sem a conta Google devolve `account_not_linked` antes de qualquer sessão. O papel vem só do banco (`papel` com `input: false` e padrão `aluno`; nenhum hook o escreve), e `acessoDaArea`/`rotaAdmin` decidem pelo papel da sessão lida no banco. |
| N2 | `aplicarLimiteSessoesAluno` roda depois de cada sessão criada, numa transação com `FOR UPDATE` na linha do aluno: logins simultâneos fazem fila, e cada um enxerga as sessões dos anteriores, então o resultado final tem no máximo 2 válidas. Se a consulta falhar, o hook apaga a sessão recém-criada antes de recusar. A sessão marcada vale como nenhuma em `lerSessao` (páginas e `/api/v1`) e em `antesDoLogin` (`/api/auth/*`, menos a lista liberada). |
| N3 | `user.create.before` devolve `{ data: { termosVersaoAceita, termosAceitoEm } }` com valores do servidor, gravados pelas colunas certas (`fieldName`), e o adaptador com `transaction: true` grava usuário e conta juntos: uma falha não deixa usuário sem aceite nem sem conta. |
| N4 | Os hooks de `account` devolvem `{ data: { accessToken: null, refreshToken: null, idToken: null } }`, que sobrescreve os tokens no merge do Better Auth, no cadastro e em todo login seguinte. Os nomes dos tokens entram em `CHAVES_SENSIVEIS` (pino e Sentry). As respostas do Better Auth no fluxo são só a `url` do Google e redirecionamentos. |

---

## Risks & Concerns

| Concern | Location (file:line) | Impact | Mitigation |
| --- | --- | --- | --- |
| Adaptador Prisma do Better Auth sem transação (padrão `transaction: false`) | `apps/web/servidor/auth/auth.ts:29`; `@better-auth/prisma-adapter/dist/index.mjs:484` | Usuário gravado sem conta Google se a segunda gravação falhar | `transaction: true`; o teste de AUTH-22 força a falha da conta e confere que não sobra usuário |
| O prazo da sessão é global: admin passa a ter teto de 30 dias | `auth.ts:47` | Admin ativo sem parar entra de novo a cada 30 dias | Aceito pelo dono ("Aceitar o teto de 30 dias (Recommended)"); as 8 h sem uso da req-015 continuam |
| Rotas do Better Auth (`/api/auth/update-user`, `/list-sessions`) não conhecem `revogada_por_limite` | `better-auth/dist/api/routes/session.mjs` | Um aparelho derrubado poderia chamar essas rotas até a próxima página | `antesDoLogin` nega por padrão, com a lista liberada de "Rotas do Better Auth com sessão revogada" |
| `antesDoLogin` roda também nas chamadas `auth.api.*` do servidor | `apps/web/servidor/auth/regras-login.ts:54`; `better-auth/dist/api/to-auth-endpoints.mjs:28-50` | Recusar `/get-session` quebraria `lerSessao`; recusar `/sign-in/` e `/callback/` impediria o aparelho derrubado de entrar de novo | Essas rotas estão na lista liberada; teste de AUTH-14 entra de novo no aparelho derrubado |
| E-mail do Google trocado para um e-mail que já existe em `usuarios` | `link-account.mjs:282` (`updateUser`) | O `UNIQUE` do e-mail faria o callback responder 500 | `user.update.before` confere `emailDeOutroUsuario` e recusa com `login_falhou` |
| Sessões expiradas ou revogadas ficam na tabela até alguém ler | `sessoes` | A tabela cresce devagar | Fora do escopo; o Better Auth apaga a sessão vencida na leitura, e `lerSessao` apaga a revogada |
| Os testes da req-000a interceptam o `fetch` do Google dentro do próprio arquivo | `auth.integration.test.ts:30-54` | Copiar o simulador para os testes AUTH duplicaria código (jscpd) | Extrair `loginGoogle` e o simulador para um helper de teste compartilhado na primeira slice |

---

## Tech Decisions (only non-obvious ones)

| Decision | Choice | Rationale |
| --- | --- | --- |
| Onde as recusas viram aviso | Código no `?error`, mapeado no servidor por `chaveDoAvisoDeEntrada` | O valor da URL nunca aparece; a regra fica num lugar testado |
| Como derrubar a sessão mais antiga | Marcar `revogada_por_limite` em vez de apagar | Sem a marca, o aparelho derrubado não saberia por que saiu (AUTH-14); a coluna já existe |
| Texto jurídico | Módulos TS transcritos do `.docx`, conferidos contra o `.docx` pelo teste | Sem biblioteca nova para ler `.docx` no app; o teste pega qualquer divergência |
| Tokens do Google | Não gravados | Escolha do dono; o Kofi não chama APIs do Google em nome do aluno |
