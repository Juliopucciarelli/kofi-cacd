# req-015-auth-admin Design

**Spec**: `.specs/features/req-015-auth-admin/spec.md`
**Status**: Draft
**Reviewed**: review.md

---

## Architecture Overview

Abordagem escolhida pelo dono: **as regras de login ficam dentro do Better Auth, em hooks**, e a rota sem sessão do convite usa um terceiro wrapper, `rotaPublica` (AD-012).

- **Login** continua em `POST /api/auth/sign-in/email`.
  - O `hooks.before` confere papel, desativação e bloqueio antes da senha.
  - O `hooks.after` conta a falha (ou zera o contador) e grava o último acesso.
  - Ninguém contorna as regras, porque não existe outro caminho de login por senha.
- **Inatividade de 8 h** fica no `hooks.before`, que roda em toda leitura de sessão do Better Auth, a do servidor e a das rotas `/api/auth/*`. O proxy, os layouts e `rotaAdmin`/`rotaAluno` leem a sessão por `obterSessaoValida`, que também confere `ativo`.
- **Redefinição de senha** usa as rotas nativas do Better Auth: `/request-password-reset`, `/reset-password/:token` e `/reset-password`.
  - O token é guardado com hash (`verification.storeIdentifier: 'hashed'`).
  - As sessões caem na troca (`revokeSessionsOnPasswordReset: true`).
- **Convite** é nosso:
  - `rotaAdmin` cria o convite.
  - `rotaPublica` aceita o convite.
  - Os serviços ficam em `apps/web/servidor/admins/`.
- **E-mail** sai por um cliente único em `packages/integracoes/src/email/`. As 3 tentativas acontecem na própria requisição, sem fila (Assumptions da spec).

```mermaid
sequenceDiagram
    participant T as /admin/entrar
    participant BA as Better Auth /sign-in/email
    participant HB as hooks.before
    participant HA as hooks.after
    participant DB as Postgres
    T->>BA: POST {email, password}
    BA->>HB: ctx.path = /sign-in/email
    HB->>DB: usuario por e-mail (papel, ativo, bloqueado_ate)
    alt aluno ou sem conta
        HB-->>T: deixa seguir (Better Auth recusa: credenciais_invalidas)
    else bloqueado_ate > agora
        HB-->>T: 423 acesso_bloqueado (sem conferir senha, sem contar)
    else ativo = false
        HB->>HB: verificarSenha
        HB-->>T: 403 conta_desativada (senha certa) / 401 credenciais_invalidas
    end
    BA->>DB: confere senha, cria sessão
    BA->>HA: returned (sessão ou APIError)
    alt falhou com INVALID_EMAIL_OR_PASSWORD e é admin ativo
        HA->>DB: UPDATE tentativas_falhas+1, bloqueado_ate se chegou a 5 (atômico, RETURNING)
        HA-->>T: 423 acesso_bloqueado (5ª) ou 401 credenciais_invalidas
    else sucesso
        HA->>DB: tentativas_falhas = 0, ultimo_login_em = agora
        HA-->>T: 200 + cookie
    end
```

```mermaid
flowchart LR
    A[Admin: Convidar] --> B[POST /api/v1/admin/convites rotaAdmin]
    B --> C[convidarAdmin]
    C -->|email_nao_configurado / email_ja_cadastrado| X[ErroDominio]
    C --> D[insere convite com token_hash]
    D --> E[enviarEmail: até 3 tentativas, Idempotency-Key = convite.id]
    E -->|falhou 3x| F[apaga convite -> falha_envio_email]
    E -->|ok| G[tx: expira convites pendentes antigos do e-mail + auditoria convite_criado]
    H[Link /admin/convite/token] --> I[page: buscarConviteValido]
    I --> J[POST /api/v1/admin/convites/aceitar rotaPublica, token no corpo]
    J --> K[aceitarConvite: UPDATE condicional aceito_em + cria usuario e conta + auditoria, uma tx]
    K --> L[cliente chama /api/auth/sign-in/email com a senha digitada -> /admin]
```

---

## Code Reuse Analysis

### Existing Components to Leverage

| Component | Location | How to Use |
| --- | --- | --- |
| `criarAuth` | `apps/web/servidor/auth/auth.ts` | Estende: `hooks`, `emailAndPassword.sendResetPassword`, `onPasswordReset`, `revokeSessionsOnPasswordReset`, `resetPasswordTokenExpiresIn: 3600`, `maxPasswordLength: 128`, `verification.storeIdentifier: 'hashed'` e uma regra de rate-limit para `/request-password-reset` |
| `hashSenha`, `verificarSenha` | `apps/web/servidor/auth/senha.ts` | Senha do convite, do primeiro admin e conferência no hook de desativado |
| `responderAuth` | `apps/web/servidor/auth/responder-auth.ts` | Estende: traduz todo erro JSON ≥ 400 do Better Auth para `{ erro: { codigo, mensagem } }` (hoje traduz só 429) |
| `criarRota`, `rotaAdmin`, `rotaAluno` | `apps/web/servidor/rotas/rota.ts` | Estende: ganha `rotaPublica` (sem sessão, limite por IP) e passa a ler a sessão por `obterSessaoValida` |
| `acessoDaArea`, `decidirAcessoPagina` | `apps/web/servidor/acesso/decidir-acesso-pagina.ts` | Admin sem sessão vai para `/admin/entrar`; a sessão vem de `obterSessaoValida` |
| `ROTAS_PUBLICAS` | `apps/web/navegacao/disponibilidade.ts` | Recebe `/admin/entrar` e `/admin/redefinir-senha` (conferidas por igualdade, como hoje). Ao lado nasce `PREFIXOS_PUBLICOS = ['/admin/convite/']`, e `decidirAcessoPagina` (`decidir-acesso-pagina.ts:30`) passa a aceitar `ROTAS_PUBLICAS.includes(caminho) \|\| PREFIXOS_PUBLICOS.some((p) => caminho.startsWith(p))` |
| `ITENS_ADMIN`, `DISPONIVEIS` | `apps/web/navegacao/itens.ts`, `disponibilidade.ts` | Item novo "Auditoria" logo abaixo de "Administradores"; `admin-admins` e `admin-auditoria` entram em `DISPONIVEIS` |
| `CODIGOS_ERRO`, `ErroDominio` | `packages/core/src/erros.ts` | Códigos novos (tabela em Error Handling) |
| `MENSAGENS`, `mensagemDoErro` | `packages/ui/src/mensagens/` | Recebem os códigos novos (vêm de `CODIGOS_ERRO` por `daApi`) e as mensagens de sucesso |
| `apiCliente` | `apps/web/cliente/api-cliente.ts` | Muda: só navega no 401 com código `nao_autenticado`, e para `/admin/entrar` quando a página atual está em `/admin` |
| `sair`, `useSair` | `apps/web/cliente/sessao.ts`, `use-sair.ts` | Ganham o destino; a casca do Admin passa `/admin/entrar` (ADMAUTH-11) |
| `consumirLimite`, `lerConfiguracao` | `packages/db` | Limite por IP de `rotaPublica` e de `/request-password-reset` (`limite_login_por_minuto`) |
| `redigir`, `CHAVES_SENSIVEIS` | `packages/integracoes/src/observabilidade/chaves-sensiveis.ts` | Já redige `senha`, `password`, `token`, `email`, `corpo`; ganha `url`, `link`, `html` e `token_hash` |
| `capturarErro`, `logger` | `packages/integracoes`, `apps/web/servidor/log.ts` | Falha final do e-mail e erro do primeiro admin |
| `Botao`, `Aviso`, `EstadoVazio`, `EstadoErro`, `Selo`, `useFeedback`, `CascaAplicacao`, primitivo `painel` | `packages/ui/src` | Telas novas |
| `criarAdminTeste`, `entrarComo`, `pedido`, `cookiesDe`, `pedirPagina`, `renderizarLayout` | `apps/web/teste/` | Testes de integração |

### Integration Points

| System | Integration Method |
| --- | --- |
| Better Auth 1.7.31 | `hooks.before` e `hooks.after` (`createAuthMiddleware`, `APIError` de `better-auth/api`), `sendResetPassword`, `onPasswordReset`. Comportamento lido em `dist/api/routes/sign-in.mjs` linhas 309-360, `dist/api/routes/password.mjs` e `dist/api/dispatch.mjs` linhas 129-156: um `APIError` lançado no after substitui `returned` |
| Resend | SDK `resend`: `emails.send(payload, { idempotencyKey })` devolve `{ data, error }`, sem lançar (External behavior da spec) |
| Postgres | `usuarios`, `contas`, `sessoes`, `verificacoes`, `convites_admin`, `auditoria`; migration `3_ultimo_login_admin` |
| Next 16 | `instrumentation.ts` chama `garantirPrimeiroAdmin` só com `NEXT_RUNTIME === 'nodejs'`, por import dinâmico; páginas de acesso num grupo de rotas sem a casca |

---

## Components

### Hooks de login — `apps/web/servidor/auth/regras-login.ts`

- **Purpose**: aplicar bloqueio, desativação e papel no `/sign-in/email` e contar as falhas.
- **Interfaces**:
  - `antesDoLogin(ctx): Promise<void>`: só age em `ctx.path === '/sign-in/email'`. Lê o usuário pelo e-mail (minúsculo), com `buscarUsuarioParaLogin`.
    - Sem usuário, ou com papel `aluno`: deixa o Better Auth recusar. Para aluno, lança `credenciais_invalidas` para não depender de ele não ter senha (ADMAUTH-03, N5).
    - Com `bloqueado_ate > agora`: lança `acesso_bloqueado` (ADMAUTH-05).
    - Com `ativo = false`: confere a senha com `verificarSenha` e lança `conta_desativada` (senha certa) ou `credenciais_invalidas` (ADMAUTH-08).
  - `depoisDoLogin(ctx): Promise<void>`: só age em `/sign-in/email`.
    - Se `ctx.context.returned` é `APIError` com código `INVALID_EMAIL_OR_PASSWORD` e o e-mail é de admin ativo: chama `registrarFalhaLogin`. Quando ela devolve `bloqueado`, lança `acesso_bloqueado` (ADMAUTH-04); senão, `credenciais_invalidas`.
    - Se houve sessão (`ctx.context.newSession`): chama `registrarLoginOk`, que só grava quando o admin ainda está ativo e sem bloqueio (ADMAUTH-06). Sem linha gravada, um pedido em paralelo bloqueou ou alguém desativou a conta entre o `before` e a criação da sessão. Nesse caso, `depoisDoLogin` apaga a sessão recém-criada (`apagarSessao(newSession.session.id)`) e lança `acesso_bloqueado` ou `conta_desativada`, conforme o estado relido. O `APIError` substitui a resposta e o cookie, porque `dispatch.mjs` troca `returned` (N1, ADMAUTH-05).
    - Os pedidos em paralelo podem testar mais de 5 senhas antes de o bloqueio ser gravado. Nenhum deles recebe sessão enquanto houver bloqueio, porque `registrarLoginOk` confere o estado de novo.
- **Dependencies**: `consultas/usuarios` (funções novas), `verificarSenha`, `BLOQUEIO_ADMIN_SEG`, `TENTATIVAS_ANTES_DO_BLOQUEIO` (as duas entram no SQL de `registrarFalhaLogin` como parâmetros, no lugar dos literais 5 e `15 minutes`).
- **Reuses**: `APIError` com o `code` igual ao código Kofi, para o `responderAuth` traduzir.

### Sessão válida — `apps/web/servidor/auth/sessao-valida.ts`

- **Purpose**: único ponto que lê a sessão, aplicando a inatividade de 8 h do admin (ADMAUTH-09, ADMAUTH-10).
- **Interfaces**:
  - `obterSessaoValida(headers: Headers, agora = new Date()): Promise<SessaoKofi | null>`:
    - chama `getSession`;
    - devolve `null` quando não há sessão ou `ativo = false`;
    - a inatividade já foi aplicada antes de `getSession` responder: `auth.api.getSession` passa por `dispatchAuthEndpoint` (`dist/api/to-auth-endpoints.mjs:44`), que roda o `hooks.before` com `ctx.path = '/get-session'`, e o hook chama `registrarAtividadeAdmin` (abaixo). Uma sessão parada há 8 h já chega apagada, e `getSession` devolve `null`.
  - `registrarAtividadeAdmin(token, agora): Promise<'ativa' | 'expirada' | 'nao_admin'>` (`packages/db/src/consultas/sessoes.ts`), dois comandos em sequência:
    1. `DELETE FROM sessoes s USING usuarios u WHERE s.token = $1 AND u.id = s.usuario_id AND u.papel = 'admin' AND s.updated_at <= agora - 8 h RETURNING s.id`: com linha, `expirada`;
    2. senão, `UPDATE sessoes s SET updated_at = agora FROM usuarios u WHERE s.token = $1 AND u.id = s.usuario_id AND u.papel = 'admin' RETURNING s.id`: com linha, `ativa`; sem linha, `nao_admin`.
  - A atividade é gravada em **toda** requisição do admin. Assim, `updated_at` é sempre o instante da última requisição, e as 8 h contam do uso real (ADMAUTH-09). O custo é uma escrita por requisição de admin, que tem poucos usuários.
- **Onde roda**: só no `hooks.before`, que cobre o `getSession` do servidor (proxy, layouts, `rota.ts`) e as rotas HTTP do próprio Better Auth (`/api/auth/get-session`, `/update-user`, `/change-password`, `/list-sessions` e as outras). O `hooks.before` (ver Hooks de login), em todo caminho que não é `/sign-in/*`, `/request-password-reset` nem `/reset-password*`, lê o token com `ctx.getSignedCookie(ctx.context.authCookies.sessionToken.name, ctx.context.secret)` (o mesmo que `dist/api/routes/session.mjs:42` faz) e chama `registrarAtividadeAdmin`. A sessão parada é apagada antes de o endpoint lê-la, e ele responde 401 (ADMAUTH-10).
- **Dependencies**: `obterAuth`, `consultas/sessoes` (`registrarAtividadeAdmin`, `apagarSessoesDoUsuario`).
- **Reuses**: substitui as chamadas diretas a `getSession` em `rota.ts` e `decidir-acesso-pagina.ts`.

### `rotaPublica` — `apps/web/servidor/rotas/rota.ts`

- **Purpose**: rota sem sessão, com o mesmo fluxo de entrada, erro, log e `x-request-id` (AD-012).
- **Interfaces**: `rotaPublica<E, S>({ entrada, saida, executar({ params, entrada, requestId, ip }) })`.
  - Limite por IP: `limite_login_por_minuto` por minuto, com a chave `publica:<ip>`.
  - O IP sai do primeiro valor de `x-forwarded-for`.
- **Reuses**: `criarRota` é refatorado para ter um passo de "quem chama" (sessão + papel, ou IP); o resto do pipeline é o mesmo.
- **IP para todas**: o `ContextoRota` dos três wrappers ganha `ip: string | null`, lido pelo mesmo passo (primeiro valor de `x-forwarded-for`). `convidarAdmin`, `desativarAdmin` e `reativarAdmin` rodam em `rotaAdmin` e recebem o IP daí para a auditoria (ADMAUTH-47).

### Cliente de e-mail — `packages/integracoes/src/email/`

- **Purpose**: único jeito de enviar e-mail (ADMAUTH-40 a ADMAUTH-42).
- **Interfaces**:
  - `criarClienteEmail({ apiKey, remetente }): ClienteEmail`.
  - `ClienteEmail.enviar({ para, assunto, html, texto, chaveIdempotencia }): Promise<void>`. Até 3 tentativas com a mesma chave e 10 s de timeout em cada (`AbortSignal.timeout`). Lança `FalhaEnvioEmail` depois da 3ª falha. Nunca põe o corpo no erro, no log ou no Sentry.
  - `obterClienteEmail(): ClienteEmail | null`: `null` sem `RESEND_API_KEY` ou sem `EMAIL_REMETENTE`.
  - `definirClienteEmail(cliente | null)`: só os testes usam, para injetar o falso. Mesmo padrão de `definirCapturador`.
- **Dependencies**: `resend` (nova dependência de `@kofi/integracoes`, já listada em `bibliotecas.md`).

### Textos dos e-mails — `apps/web/servidor/emails/`

- **Purpose**: montar assunto, HTML e texto do convite e da redefinição.
- **Interfaces**:
  - `emailConvite({ link, expiraEm })`.
  - `emailRedefinicao({ link })`.
  - Os dois devolvem `{ assunto, html, texto }`.
- **Assuntos**: "Convite para o Admin do Kofi CACD" e "Redefinir sua senha do Admin do Kofi CACD".
- **Datas**: formatadas por `formatarDataHora`.

### Serviços de admins — `apps/web/servidor/admins/`

| Função | Critérios | Ordem que importa |
| --- | --- | --- |
| `convidarAdmin({ atorId, email, ip })` | ADMAUTH-17, ADMAUTH-21, ADMAUTH-22, ADMAUTH-42, ADMAUTH-49, ADMAUTH-47 | 1. Cliente configurado? 2. E-mail livre? 3. Insere o convite (token aleatório de 32 bytes em base64url, guarda só o SHA-256). 4. Envia. 5. Falhou: apaga o convite. Deu certo: numa tx, expira os convites pendentes do e-mail criados **antes** do novo (`(created_at, id) < (novo.created_at, novo.id)`, `expira_em = agora`) e grava a auditoria `admin.convite_criado`. Expirar só depois do envio deixa o convite antigo valendo quando o novo falha. |
| `buscarConviteValido(token)` | ADMAUTH-18, ADMAUTH-19 | Por `token_hash`, com `aceito_em IS NULL AND expira_em > agora`. Devolve só `{ email }` |
| `aceitarConvite({ token, nome, senha, ip })` | ADMAUTH-20, ADMAUTH-23, ADMAUTH-48, ADMAUTH-47 | Numa tx: `UPDATE convites_admin SET aceito_em = agora WHERE token_hash = $1 AND aceito_em IS NULL AND expira_em > agora RETURNING email`. Sem linha: `convite_invalido`. E-mail já em `usuarios`: `email_ja_cadastrado` e rollback. Senão: cria `usuarios` (papel `admin`, `email_verificado`), cria `contas` (credential, Argon2id) e grava a auditoria `admin.convite_aceito`. |
| `listarAdmins()` | ADMAUTH-30 | A ordenação está na consulta |
| `desativarAdmin({ atorId, alvoId, ip })` | ADMAUTH-31, ADMAUTH-33, ADMAUTH-34, ADMAUTH-51, ADMAUTH-47 | Numa tx, `pg_advisory_xact_lock(CHAVE_LOCK_ADMINS)` primeiro. Depois: alvo é admin? (senão `nao_encontrado`); já desativado? (nada a fazer); conta os ativos além do alvo; zero dá `ultimo_admin_ativo`; grava `ativo = false`, apaga as sessões e a auditoria. |
| `reativarAdmin({ atorId, alvoId, ip })` | ADMAUTH-32, ADMAUTH-47 | Numa tx: `ativo = true`, `tentativas_falhas = 0`, `bloqueado_ate = null`, auditoria |
| `garantirPrimeiroAdmin(env)` | ADMAUTH-35 a ADMAUTH-39 | Sem variáveis: nada. Senão, numa tx com `pg_advisory_xact_lock(CHAVE_LOCK_ADMINS)`: já há admin? Nada. Senão valida e-mail e senha com o schema `PrimeiroAdmin` (motivo no log, sem a senha); e-mail de aluno? Motivo no log. Senão cria usuário, conta e auditoria `admin.criado_por_ambiente` (ator nulo). |
| `listarAuditoria({ pagina })` | ADMAUTH-43, ADMAUTH-44 | 50 por página, a mais nova primeiro, com o total |

### Redefinição de senha — `apps/web/servidor/auth/redefinicao.ts`

- **Purpose**: os callbacks de redefinição do Better Auth (ADMAUTH-24 a ADMAUTH-29, ADMAUTH-54).
- **Interfaces**:
  - `enviarLinkRedefinicao({ user, url })`:
    - nada para aluno ou admin desativado;
    - sem cliente de e-mail, `logger.warn('envio de e-mail não configurado')`;
    - senão envia `emailRedefinicao`;
    - uma falha do envio vai para `capturarErro`, e a resposta continua a mesma.
  - `aoRedefinirSenha({ user }, request)`: zera `tentativas_falhas` e `bloqueado_ate` e grava a auditoria `admin.senha_redefinida`, com o IP da requisição.
- `redirectTo` do pedido: `/admin/redefinir-senha`. O Better Auth leva para `?token=<token>` (válido) ou `?error=INVALID_TOKEN`.

### Consultas novas — `packages/db/src/consultas/`

- `login-admin.ts` (`usuarios.ts` já é dos dados fiscais):
  - `buscarUsuarioParaLogin(email)`;
  - `registrarFalhaLogin(usuarioId, agora): Promise<{ bloqueado: boolean }>`: um único comando, atômico sob concorrência, que recomeça a série depois do bloqueio (ADMAUTH-07):
    ```sql
    WITH n AS (
      SELECT id, CASE WHEN bloqueado_ate IS NOT NULL AND bloqueado_ate <= $2 THEN 1
                      ELSE tentativas_falhas + 1 END AS novo
      FROM usuarios WHERE id = $1 FOR UPDATE)
    UPDATE usuarios u SET
      tentativas_falhas = CASE WHEN n.novo >= 5 THEN 0 ELSE n.novo END,
      bloqueado_ate     = CASE WHEN n.novo >= 5 THEN $2 + interval '15 minutes'
                               WHEN u.bloqueado_ate <= $2 THEN NULL
                               ELSE u.bloqueado_ate END
    FROM n WHERE u.id = n.id
    RETURNING (n.novo >= 5) AS bloqueado;
    ```
    O contador volta a 0 no bloqueio. Depois de ele vencer, a próxima falha conta 1;
  - `registrarLoginOk(usuarioId, agora): Promise<boolean>`: `UPDATE usuarios SET tentativas_falhas = 0, bloqueado_ate = NULL, ultimo_login_em = $2 WHERE id = $1 AND ativo AND (bloqueado_ate IS NULL OR bloqueado_ate <= $2) RETURNING id`. Devolve `false` sem linha;
  - `existeUsuarioComEmail(email)`.
- `sessoes.ts`: `apagarSessao(id)`, `apagarSessoesDoUsuario(tx, usuarioId)`, `registrarAtividadeAdmin(token, agora)` (ver Sessão válida).
- `admins.ts`: `listarAdminsEConvitesPendentes`, `contarAdminsAtivosExceto(tx, id)`, `criarAdmin(tx, { email, nome, hashSenha })`, `alterarAtivoAdmin(tx, ...)`, `inserirConvite`, `apagarConvite`, `expirarConvitesAnteriores(tx, novoConvite, agora)` (só os criados antes do novo, para dois convites simultâneos não se anularem), `aceitarConviteSePendente(tx, tokenHash, agora)`, `buscarConvitePendente(tokenHash, agora)`, `comLockDosAdmins(fn)`.
- `auditoria.ts`: `registrarAuditoria(tx, { atorId, acao, entidade, entidadeId, antes, depois, ip })` e `listarAuditoria({ pagina, porPagina })`.

### Regras puras — `packages/core`

- `constantes.ts`:
  - `TENTATIVAS_ANTES_DO_BLOQUEIO = 5`, `BLOQUEIO_ADMIN_SEG = 900`, `INATIVIDADE_ADMIN_SEG = 28800` e `CONVITE_ADMIN_VALIDADE_SEG = 172800` (todas da REQ-015);
  - `REDEFINICAO_SENHA_VALIDADE_SEG = 3600` (Q2);
  - `ADMINS_POR_PAGINA_AUDITORIA = 50`.
- `auditoria/acoes.ts`: `ACOES_AUDITORIA` (`admin.convite_criado`, `admin.convite_aceito`, `admin.desativado`, `admin.reativado`, `admin.senha_redefinida`, `admin.criado_por_ambiente`), cada uma com o rótulo em português para a tela.
- `formatacao/data-hora.ts`: `formatarDataHora(instante)` em `America/Sao_Paulo` (`date-fns` v4 + `@date-fns/tz`, novas dependências de `@kofi/core`, já em `bibliotecas.md`).
- `admins/token-convite.ts`: `gerarTokenConvite(): { token, hash }` e `hashTokenConvite(token)`, com `node:crypto` (`randomBytes` e `createHash('sha256')`). Fica em `core/cripto`, ao lado do que já existe.

### Contrato — `packages/contracts/src/admins.ts`

```ts
Email = z.string().trim().toLowerCase().pipe(z.email().max(254))                                 // ADMAUTH-50; minúsculo como o Better Auth busca
EntrarAdminReq        { email: Email, senha: z.string().min(1).max(128) }                         // ADMAUTH-13
ConvidarAdminReq      { email: Email }                                                            // ADMAUTH-50
AceitarConviteReq     { token: z.string().min(1).max(64), nome: z.string().trim().min(1).max(180), senha: Senha, confirmacao }  // .refine(senha === confirmacao) ADMAUTH-23
NovaSenhaReq          { senha: Senha, confirmacao }                                               // ADMAUTH-27
PedirRedefinicaoReq   { email: Email }
PrimeiroAdmin         { email: Email, senha: Senha, nome: z.string().trim().min(1).max(180).default('Administrador') }  // ADMAUTH-35, ADMAUTH-37
Senha = z.string().min(12).max(128)                                                               // REQ-015
ListaAdminsRes        { admins: [{ id, nome, email, ativo, ultimoLoginEm: iso|null }], convites: [{ id, email, expiraEm: iso }] }
AuditoriaRes          { linhas: [{ id, criadoEm, ator: {nome,email}|null, acao, rotulo, alvo, antes, depois }], total, pagina, porPagina }
AdminAlteradoRes      { id, ativo }
ConviteCriadoRes      { email }
```

Todo e-mail que entra no banco ou numa busca passa por `Email`: o Better Auth procura o usuário com `email.toLowerCase()` (`dist/db/internal-adapter.mjs:656`) e `usuarios.email` diferencia maiúsculas, então um e-mail gravado com maiúscula nunca entraria. `inserirConvite`, `existeUsuarioComEmail`, `criarAdmin` e `buscarUsuarioParaLogin` recebem só o e-mail já normalizado. O e-mail do convite aceito vem de `convites_admin.email`, gravado normalizado.

As mensagens de validação ("Preencha este campo.", "A senha precisa ter de 12 a 128 caracteres.", "As senhas não conferem.") ficam no schema e o formulário as usa. `AmbienteWeb` ganha `RESEND_API_KEY`, `EMAIL_REMETENTE`, `ADMIN_EMAIL`, `ADMIN_SENHA` e `ADMIN_NOME`, todos opcionais e como texto livre, para um valor inválido não derrubar a subida (ADMAUTH-37). A validação deles é do serviço.

### Rotas de API

| Rota | Wrapper | Serviço |
| --- | --- | --- |
| `POST /api/v1/admin/convites` | `rotaAdmin` | `convidarAdmin` |
| `POST /api/v1/admin/convites/aceitar` | `rotaPublica` | `aceitarConvite` |

O token do convite vai no corpo (`AceitarConviteReq.token`), nunca no caminho: o pipeline de `rota.ts` loga e manda ao Sentry o `pathname` (`rota.ts:111` e `:121`), e o corpo não é logado (N4, ADMAUTH-46).
| `POST /api/v1/admin/admins/[id]/desativar` | `rotaAdmin` | `desativarAdmin` |
| `POST /api/v1/admin/admins/[id]/reativar` | `rotaAdmin` | `reativarAdmin` |

As listas (admins e auditoria) são lidas pelos Server Components, que chamam os serviços diretamente (`frontend.md`, Dados). Depois de uma ação, a tela chama `router.refresh()`.

### Telas

A pasta do Admin é reorganizada em dois grupos de rotas:
- `app/admin/(painel)/`: o `layout.tsx` atual, com a casca, `page.tsx`, `admins/` e `auditoria/`;
- `app/admin/(acesso)/`: `layout.tsx` sem casca, só com o logo centralizado e o cartão; contém `entrar/`, `convite/[token]/` e `redefinir-senha/`.

Sem os grupos, o layout com a casca exigiria sessão nas páginas de login.

| Tela | Componentes | Estados e feedback |
| --- | --- | --- |
| `/admin/entrar` | `FormularioEntrar` (feature) com `Formulario`, `CampoTexto` (e-mail; senha com `tipo="password"`), `Botao`, link "Esqueci a senha" | Redireciona quem já tem sessão (ADMAUTH-12, ADMAUTH-16). Erro da API em `<Aviso tipo="perigo">` acima do formulário. Botão "Entrando…" desabilitado durante o envio (ADMAUTH-14). `?redefinida=1` mostra o `<Aviso tipo="sucesso">` de ADMAUTH-27 |
| `/admin/convite/[token]` | Server Component chama `buscarConviteValido`; `FormularioAceitarConvite` | Inválido: `<Aviso tipo="perigo">` sem formulário (ADMAUTH-19). Sucesso: o cliente chama `sign-in/email` e navega para `/admin` |
| `/admin/redefinir-senha` | sem `token`: `FormularioPedirRedefinicao`; com `token`: `FormularioNovaSenha`; com `error=INVALID_TOKEN`: `<Aviso>` de ADMAUTH-28 | O pedido sempre mostra a mensagem de ADMAUTH-24 |
| `/admin/admins` | `CabecalhoPagina` ("Administradores", ação primária "Convidar administrador"); `TabelaDados` com as colunas da ADMAUTH-30; `Selo` para a situação, com três variantes novas em `selo.tsx` (o próprio arquivo diz que as variantes nascem com a feature que precisa delas): `sucesso` ("Ativo"), `neutro` ("Desativado") e `aviso` ("Convite pendente"); `MenuAcoes` por linha (Desativar/Reativar); `ModalConvidarAdmin` (`Modal` + `Formulario`); `ModalConfirmacao` | Sucesso por toast (`convite_enviado`, `admin_desativado`, `admin_reativado`); erro da ação por toast com `mensagemDoErro`. Falha ao carregar: `loading.tsx` com esqueleto e `error.tsx` com `EstadoErro` e "Tentar de novo" (ADMAUTH-53) |
| `/admin/auditoria` | `CabecalhoPagina`; `TabelaDados` + `Paginacao` (`?pagina=` lido pela página; links, sem `nuqs`); linha abre `PainelLateral` (primitivo `painel`) com antes e depois em `<pre>` formatado | Vazio: a própria `TabelaDados` mostra uma linha única com o texto de ADMAUTH-45 (prop `textoVazio`), sem `EstadoVazio`, que exige ícone, título e uma ação que a auditoria vazia não tem (`estado-vazio.tsx:8`); erro: `EstadoErro` |

**Componentes novos do catálogo** (`packages/ui/src/componentes/`, criados porque a spec precisa e nenhum existe):
- `Formulario` + `CampoTexto`: `react-hook-form` e `@hookform/resolvers/zod`, novas dependências já em `bibliotecas.md`;
- `Modal` e `ModalConfirmacao`: Radix Dialog e AlertDialog, de `radix-ui`, que já está instalado;
- `TabelaDados`: `@tanstack/react-table` com `manualSorting` e `manualPagination`;
- `Paginacao`;
- `CabecalhoPagina`;
- `MenuAcoes`: sobre o primitivo `menu-suspenso`.

**Catálogo de mensagens** (`packages/ui/src/mensagens/catalogo.ts`):
- `convite_enviado`: o texto recebe o e-mail. `useFeedback` ganha `{ valores }` para interpolar `{email}`.
- `admin_desativado`, `admin_reativado`, `senha_redefinida` e `pedido_redefinicao_enviado`.
- Os códigos novos de `CODIGOS_ERRO` entram por `daApi`.

---

## Data Models

Migration `packages/db/prisma/migrations/3_ultimo_login_admin/migration.sql`:

```sql
ALTER TABLE usuarios ADD COLUMN ultimo_login_em TIMESTAMPTZ NULL;
```

Sem mais tabelas: `convites_admin`, `auditoria`, `verificacoes`, `tentativas_falhas` e `bloqueado_ate` já existem (req-000a). O convite "substituído" é gravado como `expira_em = agora`, sem coluna nova. A migration roda em `kofi_test` pelo globalSetup. Na base `kofi`, só com pedido explícito, junto com a `2_reserva_cota_free`, que também está pendente.

---

## Error Handling

**Códigos novos em `CODIGOS_ERRO`** (status, com a mensagem literal da spec):

| Código | Status | Critério |
| --- | --- | --- |
| `credenciais_invalidas` | 401 | ADMAUTH-03 |
| `acesso_bloqueado` | 423 | ADMAUTH-04, ADMAUTH-05 |
| `conta_desativada` | 403 | ADMAUTH-08 |
| `convite_invalido` | 410 | ADMAUTH-19 |
| `link_invalido` | 410 | ADMAUTH-28 |
| `email_ja_cadastrado` | 409 | ADMAUTH-22 |
| `ultimo_admin_ativo` | 409 | ADMAUTH-33 |
| `email_nao_configurado` | 503 | ADMAUTH-42 |
| `falha_envio_email` | 502 | ADMAUTH-49 |
| `nao_encontrado` | 404 | alvo de desativar/reativar que não é admin |

**`responderAuth`** traduz toda resposta JSON do Better Auth com status ≥ 400:
- `code` que é um código Kofi (lançado pelos hooks) sai como está;
- `INVALID_EMAIL_OR_PASSWORD` vira `credenciais_invalidas`;
- `INVALID_TOKEN` em `/reset-password` vira `link_invalido`;
- `PASSWORD_TOO_SHORT` e `PASSWORD_TOO_LONG` viram `entrada_invalida` com o campo `senha`;
- 429 continua como hoje;
- o resto segue pelo status: 401 vira `nao_autenticado` (sessão ausente, e o `apiCliente` leva ao login), 403 vira `sem_permissao`, outro 4xx vira `entrada_invalida` e 5xx vira `erro_interno`.
- Os `Set-Cookie` da resposta original vão junto na traduzida.

Redirecionamentos (OAuth do Google, callback de redefinição) passam intactos.

**`apiCliente`**: o 401 só navega quando o código é `nao_autenticado`, para `/admin/entrar` se `location.pathname` começa com `/admin`, senão para `/?motivo=nao_autenticado`. Um login errado (`credenciais_invalidas`, 401) fica na tela.

---

## Must never

| # | Mechanism |
| --- | --- |
| N1 | `antesDoLogin` recusa a sessão para `bloqueado_ate` no futuro ou `ativo = false` antes de o Better Auth criá-la, e `depoisDoLogin` apaga a sessão criada quando `registrarLoginOk` acha bloqueio ou desativação gravados em paralelo. O `hooks.before` roda em toda leitura de sessão, a nossa (`getSession` em proxy, layouts e `rotaAdmin`) e a das rotas `/api/auth/*`, e chama `registrarAtividadeAdmin`, que grava a atividade em toda requisição e apaga a sessão de admin parada há 8 h. `desativarAdmin` apaga as sessões na mesma tx, e o `ativo = false` também barra qualquer sessão que sobrar (BASE-34). |
| N2 | Convite: só `token_hash` (SHA-256) vai ao banco; o aceite é um `UPDATE` condicional (`aceito_em IS NULL AND expira_em > agora`) que só uma tx vence; um convite novo expira os anteriores; não há fila, então o token só existe em memória e no e-mail. Redefinição: `verification.storeIdentifier: 'hashed'`, prazo de 3600 s e `consumeVerificationValue` do Better Auth no uso. |
| N3 | `desativarAdmin` toma `pg_advisory_xact_lock(CHAVE_LOCK_ADMINS)` e conta os ativos além do alvo na mesma tx, antes de gravar: duas desativações concorrentes ficam em série e a segunda vê a primeira. |
| N4 | A auditoria grava só campos de uma lista fechada por ação (`email`, `nome`, `ativo`, `expira_em`); o cliente de e-mail não loga nem envia o payload ao Sentry; `CHAVES_SENSIVEIS` ganha `link`, `html` e `token_hash` (`url` não entra: o breadcrumb guarda a URL sem query, BASE-42); o Sentry troca `/admin/convite/<token>` por `/admin/convite/[token]` na URL do evento e nos breadcrumbs e descarta o `referer`; o token do convite viaja no corpo do aceite, nunca no caminho que `rota.ts` loga; os schemas de saída não têm campo de token ou senha. Um teste lê o log capturado, as linhas de `auditoria` e as respostas de um fluxo de convite e redefinição e procura o token e a senha. |
| N5 | `antesDoLogin` recusa papel `aluno`; `obterSessaoValida` + `acessoDaArea`/`rotaAdmin` conferem o papel lido do banco; AD-002 (sem vínculo de contas). |

---

## Risks & Concerns

| Concern | Location (file:line) | Impact | Mitigation |
| --- | --- | --- | --- |
| Hooks dependem de códigos internos do Better Auth (`INVALID_EMAIL_OR_PASSWORD`, `INVALID_TOKEN`) | `better-auth/dist/api/routes/sign-in.mjs:325-339`, `password.mjs:162` | Atualizar o Better Auth pode mudar o código e desligar a contagem de falhas sem erro | Versão fixa (`1.7.31`); os testes de ADMAUTH-04 e ADMAUTH-28 falham se o código mudar |
| `responderAuth` passa a reescrever erros de todo o Better Auth | `apps/web/servidor/auth/responder-auth.ts:9` | Fluxo do Google poderia receber outro corpo | Só reescreve JSON com status ≥ 400; os testes BASE-26 e BASE-29 continuam no gate |
| `apiCliente` deixa de navegar em todo 401 | `apps/web/cliente/api-cliente.ts:62` | Um 401 com outro código ficaria sem redirecionar | O único 401 além de `nao_autenticado` é `credenciais_invalidas`; o teste CASCA do 401 continua |
| Mover `app/admin/layout.tsx` para `(painel)/` | `apps/web/app/admin/` | Imports relativos e testes da casca quebram | Movido com `git mv` na primeira slice; os testes da req-000b continuam no gate |
| `register` do instrumentation roda também no Edge | `apps/web/instrumentation.ts:4` | Prisma no Edge quebraria a subida | Import dinâmico só com `NEXT_RUNTIME === 'nodejs'` |
| Atividade do admin gravada em toda requisição | `apps/web/proxy.ts:6` | Uma navegação dispara proxy, layout e rota, então 2 ou 3 `UPDATE` por página | Aceito: há poucos admins, e gravar menos deixaria a sessão cair antes das 8 h reais (ADMAUTH-09). Aluno não grava nada |

---

## Tech Decisions

| Decision | Choice | Rationale |
| --- | --- | --- |
| Inatividade de 8 h só para admin | `obterSessaoValida` com `sessoes.updated_at`, não `session.expiresIn` | `expiresIn` é global e mudaria a sessão do aluno, que é da req-001 |
| Sessão depois de aceitar o convite | O cliente chama `sign-in/email` com a senha que acabou de digitar | Uma rota nossa não cria cookie do Better Auth sem duplicar a lógica de sessão; o login passa pelos mesmos hooks |
| Convite substituído | `expira_em = agora`, sem coluna nova | Atende ADMAUTH-19 e ADMAUTH-21 sem migration |
| Status do bloqueio | 423 | Distingue do 429 do rate-limit por IP, que tem outra mensagem |
| `rotaPublica` | Terceiro wrapper, decisão de projeto | AD-012 |
