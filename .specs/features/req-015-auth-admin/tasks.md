# req-015-auth-admin Tasks

**Approved**: 2026-12-23 - user: "Aprovo, pode seguir nas oito slices e fazer os commits locais"
**Slice gate**: `pnpm exec vitest run --reporter=verbose <arquivos de teste da slice>`
**Run unidade**: `pnpm exec vitest run --project unidade --reporter=verbose`
**Run integracao**: `pnpm exec vitest run --project integracao --reporter=verbose`
**Build**: `pnpm build; pnpm typecheck; pnpm lint; pnpm test; pnpm jscpd; pnpm knip`

Antes da S1, fora de slice: commit `docs(specs)` com spec, design, review, tasks e AD-012. Os testes de integração rodam no `kofi_test`. A base `kofi` só recebe a migration `3_ultimo_login_admin` com pedido explícito do dono. Nenhum teste chama o Resend: o cliente de e-mail é trocado por um falso com `definirClienteEmail` (Q11).

## Slices

- [x] **S1** Login do admin de ponta a ponta: entrar, sair, redirecionar - ADMAUTH-01..03, ADMAUTH-06, ADMAUTH-11..16
  Where:
  - migration `3_ultimo_login_admin` e `packages/db/prisma/schema.prisma`;
  - `packages/core/src/{erros.ts,constantes.ts}` e `packages/contracts/src/admins.ts` (`Email`, `EntrarAdminReq`);
  - `packages/db/src/consultas/{usuarios.ts,sessoes.ts}` (`buscarUsuarioParaLogin`, `registrarLoginOk`);
  - `apps/web/servidor/auth/{auth.ts,regras-login.ts,responder-auth.ts,sessao-valida.ts}`, `apps/web/servidor/acesso/decidir-acesso-pagina.ts`, `apps/web/servidor/rotas/rota.ts`, `apps/web/navegacao/disponibilidade.ts`;
  - `apps/web/cliente/{api-cliente.ts,sessao.ts,use-sair.ts}`;
  - `app/admin/(painel)/` (com `git mv` do layout e da página atuais) e `app/admin/(acesso)/entrar/`;
  - `packages/ui/src/componentes/{formulario,campo-texto}.tsx` e `packages/ui/src/mensagens/catalogo.ts`.

  Gate also runs: `apps/web/servidor/rotas/rota.integration.test.ts`, `apps/web/servidor/acesso/*.test.ts`, `apps/web/cliente/*.test.ts`, os testes da casca do Admin e `packages/ui/src/mensagens/mensagem-do-erro.test.ts`.
- [x] **S2** Bloqueio, conta desativada e 8 h parado - ADMAUTH-04, ADMAUTH-05, ADMAUTH-07..10
  Where: `registrarFalhaLogin` e `registrarAtividadeAdmin`, `antesDoLogin`/`depoisDoLogin` completos e o `hooks.before` nas outras rotas do Better Auth.
- [x] **S3** Primeiro admin pelas variáveis de ambiente - ADMAUTH-35..39
  Where:
  - `packages/contracts/src/ambiente.ts` (variáveis opcionais) e `PrimeiroAdmin`;
  - `packages/db/src/consultas/{admins.ts,auditoria.ts}` (`criarAdmin`, `comLockDosAdmins`, `registrarAuditoria`);
  - `packages/core/src/auditoria/acoes.ts`;
  - `apps/web/servidor/admins/garantir-primeiro-admin.ts` e `apps/web/instrumentation.ts`.
- [x] **S4** Cliente de e-mail e criar convite - ADMAUTH-17, ADMAUTH-21, ADMAUTH-22, ADMAUTH-40..42, ADMAUTH-49, ADMAUTH-50
  Where:
  - `packages/integracoes/src/email/` (dependência `resend`) e `CHAVES_SENSIVEIS`;
  - `apps/web/servidor/emails/convite.ts` e `apps/web/servidor/admins/convidar-admin.ts`;
  - `app/api/v1/admin/convites/route.ts`;
  - `packages/core/src/cripto/token-convite.ts` e `packages/core/src/formatacao/data-hora.ts` (`date-fns`, `@date-fns/tz`).
- [x] **S5** Aceitar convite pela rota pública - ADMAUTH-18..20, ADMAUTH-23, ADMAUTH-48
  Where: `rotaPublica` e AD-012 em `rota.ts`, `app/api/v1/admin/convites/aceitar/route.ts`, `apps/web/servidor/admins/aceitar-convite.ts`, `app/admin/(acesso)/convite/[token]/`.
- [x] **S6** Redefinição de senha - ADMAUTH-24..29, ADMAUTH-54
  Where: `apps/web/servidor/auth/redefinicao.ts`, opções de redefinição e `verification.storeIdentifier` em `auth.ts`, `apps/web/servidor/emails/redefinicao.ts`, `app/admin/(acesso)/redefinir-senha/`.
- [x] **S7** Gestão de administradores - ADMAUTH-30..34, ADMAUTH-51..53
  Where:
  - `apps/web/servidor/admins/{listar-admins,desativar-admin,reativar-admin}.ts` e `app/api/v1/admin/admins/[id]/{desativar,reativar}/route.ts`;
  - `app/admin/(painel)/admins/` (com `loading.tsx` e `error.tsx`);
  - `packages/ui/src/componentes/{modal,modal-confirmacao,tabela-dados,cabecalho-pagina,menu-acoes}.tsx`, variantes de `selo.tsx` e `DISPONIVEIS`.
- [x] **S8** Tela da auditoria e os registros sem segredo - ADMAUTH-43..47
  Where: `listarAuditoria`, `app/admin/(painel)/auditoria/`, `packages/ui/src/componentes/paginacao.tsx`, item "Auditoria" em `ITENS_ADMIN` e `DISPONIVEIS`.
  - **ADMAUTH-47:** cada slice de S3 a S7 já testa a linha da sua ação com um teste que leva esse nome. A S8 fecha o critério com um teste que confere as seis ações juntas.
  - **ADMAUTH-46:** um teste roda os fluxos de convite e de redefinição e procura o token e a senha no log capturado, na `auditoria`, nas respostas e no Sentry falso.

## Handoff

**Settled mid-build:** none
**Dispatched:** Verifier at 65a4650 (2026-12-23), diff d6150c8..65a4650; no screens sub-agent (no capture cited)
**Walked:** none
