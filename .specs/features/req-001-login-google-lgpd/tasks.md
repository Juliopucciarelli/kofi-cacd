# req-001-login-google-lgpd Tasks

**Approved**: 2026-12-23 - user: "sim" (à pergunta "Você aprova as 6 slices da req-001 e os commits locais (os documentos primeiro, depois um por slice)?")

**Slice gate**: `pnpm exec vitest run --reporter=verbose <arquivos de teste da slice>`
**Run unidade**: `pnpm exec vitest run --project unidade --reporter=verbose`
**Run integracao**: `pnpm exec vitest run --project integracao --reporter=verbose`
**Build**: `pnpm build; pnpm typecheck; pnpm lint; pnpm test; pnpm jscpd; pnpm knip`

Antes da S1, fora de slice: commit `docs(specs)` com spec, design, review, tasks, AD-013 e o roteiro. Sem migration nesta feature. Os testes rodam no `kofi_test` e simulam o Google interceptando o `fetch` de `oauth2.googleapis.com` (nenhuma chamada real). O fechamento da feature exige um login com o Google de verdade (C2), que depende das credenciais do Google Cloud.

## Slices

- [x] **S1** Entrar com Google pela página `/`: cadastro com aceite, numa transação - AUTH-01..03, AUTH-10, AUTH-22
  Where:
  - `packages/core/src/constantes.ts` (`TERMOS_VERSAO_ATUAL`, `SESSAO_ALUNO_VALIDADE_SEG`, `MAX_SESSOES_ALUNO`);
  - `apps/web/servidor/auth/auth.ts` (`transaction: true`, `user.additionalFields` com `fieldName`, `databaseHooks.user.create.before`) e `apps/web/servidor/auth/regras-aluno.ts`;
  - `apps/web/servidor/auth/sessao-valida.ts` (`lerSessao`) e `apps/web/app/page.tsx`, `app/_publico/{botao-google,rodape-juridico}.tsx`, `apps/web/cliente/sessao.ts` (`entrarComGoogle`);
  - helper de teste com o Google simulado, extraído de `auth.integration.test.ts` e reutilizado por ele.

  Gate also runs: `apps/web/servidor/auth/auth.integration.test.ts`, `apps/web/app/_publico/aviso-do-motivo.test.tsx`, `apps/web/cliente/*.test.ts`.
- [x] **S2** Login seguinte, nome padrão, evento, tokens fora do banco e o Admin fechado - AUTH-04, AUTH-05, AUTH-11, AUTH-18, AUTH-21
  Where: `nomePadraoDoEmail` em `packages/core/src/auth/login-aluno.ts`; `overrideUserInfoOnSignIn` e `mapProfileToUser` no Google; `user.create.after` e hooks de `account` em `regras-aluno.ts`; `CHAVES_SENSIVEIS`.
  Gate also runs: `packages/integracoes/src/observabilidade/logger.test.ts`.
- [x] **S3** Recusas e avisos na volta para `/` - AUTH-06..09
  Where: `chaveDoAvisoDeEntrada` em `login-aluno.ts`; `user.validateUserInfo` (também o e-mail de outro usuário, no lugar de `user.update.before`; design.md), `session.create.before`, `comoErroDeLogin` e `onAPIError.errorURL`; `emailDeOutroUsuario` e `buscarAtivoDoUsuario` em `packages/db/src/consultas/sessoes-aluno.ts`; as chaves `login_*` em `AVISOS_DE_ENTRADA` (design.md); `AvisoDeEntrada` em `/`.

  Gate also runs: `packages/ui/src/mensagens/*.test.ts`, `apps/web/app/_publico/*.test.tsx`, os testes de ADMAUTH em `apps/web/servidor/auth/` (o `session.create.before` vale também para o login do admin).
- [x] **S4** Sessão de 30 dias fixos e "Sair" - AUTH-12, AUTH-13, AUTH-17
  Where: `session.expiresIn` e `disableSessionRefresh` em `auth.ts`.
  Gate also runs: os testes de ADMAUTH-09 e ADMAUTH-10 (`apps/web/servidor/auth/regras-login.integration.test.ts`).
- [x] **S5** Limite de 2 sessões e o aviso no aparelho derrubado - AUTH-14..16
  Where:
  - `aplicarLimiteSessoesAluno` e `sessaoRevogadaPorLimite` em `sessoes-aluno.ts`; `session.create.after` e `session.additionalFields.revogadaPorLimite`;
  - `lerSessao` com o motivo, `acessoDaArea`, `rota.ts` (401 `sessao_outro_dispositivo`), `antesDoLogin` (rotas negadas por padrão, lista liberada do design);
  - `CODIGOS_ERRO`, `erros.test.ts`, `MENSAGENS`, fixtures de CASCA-32 e `apiCliente` (`/?motivo=<código>`).

  Gate also runs: `apps/web/servidor/rotas/rota.integration.test.ts`, `apps/web/servidor/acesso/*.test.ts`, `packages/core/src/erros.test.ts`, `ferramentas/*.test.ts`, os testes de ADMAUTH em `apps/web/servidor/auth/`.
- [x] **S6** Termos, Privacidade e Reembolso públicos - AUTH-19, AUTH-20, AUTH-23
  Where: `apps/web/app/(publico)/` (páginas, `_textos/*.ts`, `_componentes/documento-juridico.tsx`), `ROTAS_PUBLICAS`; o teste de AUTH-19 lê os `.docx` de `docs/engenharia/Documentos_Juridicos_Kofi/` com um leitor de zip mínimo (`node:zlib`) dentro do próprio teste.
  - **AUTH-23:** um teste confere os alvos de toque (classes de tamanho mínimo) e a ausência de largura fixa maior que a tela; a medida real a 360px é a C1.

## Checks

**C1** - `/`, `/termos`, `/privacidade` e `/reembolso` a 360px sem rolagem horizontal e com botão e links de pelo menos 44×44px, nos temas claro e escuro (AUTH-23)
Proof: walk `pnpm --filter web dev`, janela a 360x780 e a 1440x900, sem sessão

**C2** - Login com uma conta Google de verdade: botão em `/`, tela do Google com os escopos `openid email profile`, volta em `/inicio`, linha nova em `usuarios` com `termos_versao_aceita = "1.1"` e `contas.access_token` nulo (AUTH-02, AUTH-03)
Proof: walk feito pelo dono com `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET` preenchidos em `apps/web/.env.local` ("Esperar as credenciais")

## Handoff

**Settled mid-build:** S1, BASE-52 (`app/layout.test.tsx`) trocou o placeholder `<h1>Kofi CACD</h1>` pelo título de AUTH-01; o dono, à pergunta "Posso trocar essa asserção do BASE-52 de "Kofi CACD" para "Entre na sua conta"?", respondeu "Sim". Antes da S1, o teste ADMAUTH-39 passou a limpar as variáveis ADMIN_* (dono: "sim e sim").
**Dispatched:** Verifier (validate.md), 2026-12-23, sobre o HEAD do commit das provas que segue o commit desta linha, diff 5b36f1c..HEAD; sem screens sub-agent (nenhum critério cita captura)
**Walked:** C1, 2026-12-24, Chromium (Playwright) contra o servidor de desenvolvimento em `localhost:3000`, sem sessão: `/`, `/termos`, `/privacidade` e `/reembolso` a 360x780 e 1440x900, temas claro e escuro (`data-tema` conferido). Nas 16 combinações, `scrollWidth` igual a `clientWidth` (sem rolagem horizontal), e todos os links e botões visíveis com pelo menos 44x44px. Capturas olhadas: a tabela da Privacidade cabe nos 360px. C2, 2026-12-24, o dono entrou em `/` com a própria conta Google e voltou em `/inicio` ("deu certo"). Leitura no `kofi`: usuário novo com papel `aluno`, `termos_versao_aceita = "1.1"`, `termos_aceito_em` preenchido, `email_verificado` verdadeiro; conta `google` com escopo `openid userinfo.email userinfo.profile` e `access_token`, `refresh_token` e `id_token` nulos; 1 sessão válida de 30 dias; 1 evento `conta_criada`. `imagem_url` ficou nulo: o código grava a foto quando o Google manda `picture` (AUTH-04/05 provam); a conta Workspace usada provavelmente não a envia
