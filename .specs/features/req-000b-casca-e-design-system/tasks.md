# req-000b-casca-e-design-system Tasks

**Approved**: 2026-12-22 - user: "Sim" (tema claro e escuro, CASCA-46 a CASCA-50 e S10), "Aprovado"
**Slice gate**: `pnpm exec vitest run --reporter=verbose <arquivos de teste da slice>`
**Run unidade**: `pnpm exec vitest run --project unidade --reporter=verbose`
**Run integracao**: `pnpm exec vitest run --project integracao --reporter=verbose`
**Build**: `pnpm build; pnpm typecheck; pnpm lint; pnpm test; pnpm jscpd; pnpm knip`

Antes da S1, fora de slice: a branch `feat/req-000b-casca-e-design-system` nasce de `feat/req-000a-fundacao`
depois do commit do dono que fecha a req-000a. As versões das bibliotecas são as de `design.md` (Bibliotecas
novas), nenhuma publicada há menos de 1 dia; `lucide-react` fica na versão anterior à 1.95.0.

## Slices

- [x] **S1** Casca mínima do aluno em `/inicio`, protegida pelo proxy, com tokens e fontes - CASCA-01, CASCA-02, CASCA-04, CASCA-05, CASCA-18
  Where: `packages/ui` (`tsconfig`, `package.json`, `estilos/tokens.css`, `componentes/casca/casca-aplicacao.tsx` só com barra e `<main>`), `apps/web` (`package.json`, `postcss.config.mjs`, `app/globals.css`, `app/layout.tsx`, `app/(aluno)/layout.tsx`, `app/(aluno)/inicio/page.tsx`, `proxy.ts`, `servidor/acesso/`), `vitest.config.ts` (arquivos `.integration.test.tsx` no projeto `integracao`), `knip.json`, `docs/engenharia/bibliotecas.md`, `front-design-system.md` §8 e `node scripts/sync-skills.mjs`
  Gate also runs: `apps/web/app/layout.test.tsx` (BASE-52)
- [x] **S2** Regra de lint contra cor solta - CASCA-03
  Where: `eslint.config.*`, `ferramentas/exemplos/lint/`, `ferramentas/lint.test.ts`
- [x] **S3** Menu lateral do aluno, disponibilidade e item ativo - CASCA-06..10, CASCA-14
  Where: `apps/web/navegacao/`, `packages/ui/src/utilitarios/cn.ts`, `packages/ui/src/componentes/selo.tsx`, `componentes/casca/casca-aplicacao.tsx`, `app/(aluno)/_casca/casca-aluno.tsx`, Testing Library e jsdom
- [x] **S4** Catálogo de mensagens, `Aviso` e o motivo em `/` - CASCA-29, CASCA-32..34, CASCA-45
  Where: `packages/ui/src/mensagens/`, `componentes/aviso.tsx`, `apps/web/app/{page.tsx,_publico/}`, `apps/web/navegacao/termos-proibidos.test.ts`, exemplos de catálogo em `ferramentas/exemplos/tipos/`
- [x] **S5** `apiCliente`, `ErroApi` e provedor de dados - CASCA-35..41
  Where: `apps/web/cliente/{api-cliente.ts,provedor-dados.tsx}`, `app/provedores.tsx`
- [x] **S6** Toasts, `EstadoVazio` e `EstadoErro` - CASCA-23..28, CASCA-30, CASCA-31
  Where: `packages/ui/src/feedback/`, `componentes/{botao,estado-vazio,estado-erro}.tsx`, `app/provedores.tsx`
- [x] **S7** Menu da conta, "Sair", menu no celular e ordem do Tab - CASCA-11..13, CASCA-15
  Where: `componentes/casca/{casca-aplicacao,menu-lateral,menu-conta}.tsx`, `primitivos/{menu-suspenso,painel,dica}.tsx` (a dica dos ícones entre 768 e 1023px), `apps/web/cliente/sessao.ts`, `casca-aluno.tsx`, `ferramentas/teste/largura-da-tela.ts`
- [x] **S8** Casca do Admin e acesso por papel - CASCA-16, CASCA-17, CASCA-19..22
  Where: `apps/web/app/admin/{layout.tsx,page.tsx,_casca/casca-admin.tsx}`, `ITENS_ADMIN`, `servidor/acesso/`, `cliente/use-sair.ts`, `teste/paginas.ts`, `app/acesso.integration.test.tsx` (acesso das duas áreas num arquivo só)
- [x] **S9** PWA: manifest, link e ícones - CASCA-42..44
  Where: `apps/web/app/manifest.ts`, `app/icones/`, `packages/ui/src/estilos/cores-pwa.ts`, `metadata` de `app/layout.tsx`, matcher do `proxy.ts`

- [x] **S10** Tema claro e escuro - CASCA-46..50
  Where: `packages/ui/src/estilos/{tokens.css,leitor-tokens.ts}`, `packages/ui/src/tema/`, menu da conta e logo em `componentes/casca/`, `apps/web/app/{layout.tsx,provedores.tsx}`, `ferramentas/teste/radix-jsdom.ts`
  Gate also runs: `apps/web/app/layout.test.tsx` (BASE-52, CASCA-04)

## Checks

**C1** - A casca do aluno em `/inicio` a 1440px e a 360px segue `front-componentes-e-layout.md` §9 (barra lateral, barra de 64px, painel "Abrir menu" no celular, alvos de 44px) (CASCA-05, CASCA-13)
Proof: walk `pnpm --filter web dev`, `/inicio` com sessão de aluno, janela a 1440x900 e a 360x780

**C2** - A casca do Admin a 1440px sem aviso e a 1024px com o aviso "Tela pequena para o Admin" (CASCA-16)
Proof: walk `pnpm --filter web dev`, `/admin` com sessão de admin, janela a 1440x900 e a 1024x768

**C3** - O Chrome oferece instalar o app em `localhost` e abre em `/inicio` em janela própria (CASCA-42, CASCA-43)
Proof: walk `pnpm --filter web build && pnpm --filter web start`, Chrome em `http://localhost:3000/inicio`, ícone de instalar na barra de endereço

**C4** - A casca do aluno no tema escuro a 1440px e a 360px, sem piscar o tema claro ao recarregar (CASCA-46, CASCA-49, CASCA-50)
Proof: walk `pnpm --filter web dev`, `/inicio` com sessão de aluno, sistema operacional no escuro, janela a 1440x900 e a 360x780

## Handoff

**Settled mid-build:** depois da S3, o dono mandou o Manual da Marca v1.0 e o logo: "Mantém os tons ajustados, segue com a logo em anexo". CASCA-06 passou a pedir o logo oficial (spec Q13, AD-008); entra num commit próprio antes da S4. Depois da S4, o dono pediu a main atualizada com tudo, antes do Verifier, como exceção ao §5 da `colaboracao.md`: "Tudo, até a S4 da 000b", "Push direto na main". O PR por feature volta a valer no fim da 000b.
**Dispatched:** Verifier (validate.md), round 1, sobre `4bdfd9d..HEAD` depois do check_proofs; sem screens sub-agent (nenhuma captura vincula, AD-007)
**Walked:** 2026-12-22, Playwright 1.58 (Chromium) no app local sobre a base `kofi`, com aluno.dev e admin.dev (login real pela API do Better Auth). C1: `/inicio` a 1440x900 com barra de 64px, menu lateral de 240px, logo de 32px e "Menu da conta" com o nome, Tema e Sair; a 360x780 sem menu lateral, "Abrir menu" abre o painel com os mesmos itens e Esc fecha; nenhum alvo abaixo de 44px e sem rolagem horizontal. Achado: a borda do menu lateral parava na altura do conteúdo; corrigido (área abaixo da barra com `flex-1`) e revisto. C2: `/admin` a 1440x900 sem o aviso e a 1024x768 com "Tela pequena para o Admin" acima de "Painel administrativo". C3: `next build` + `next start`, manifest e apple-touch-icon no `<head>`, os 4 ícones em PNG no tamanho declarado, `Page.getInstallabilityErrors` vazio e manifest sem erros no Chromium; o ícone de instalar na barra e a janela própria não aparecem em modo headless e ficam para conferência manual. C4: sistema no escuro, `data-tema="escuro"` e fundo `#0B282E` já no primeiro quadro ao recarregar, logo escuro visível e o claro escondido, a 1440 e a 360; "Escuro" escolhido no menu com o sistema claro aplica sem recarregar e abre escuro no primeiro quadro.
