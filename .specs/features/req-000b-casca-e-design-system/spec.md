# req-000b-casca-e-design-system Specification

**Approved**: 2026-12-22 - user: "Sim" (tema claro e escuro, CASCA-46 a CASCA-50 e S10), "Mantém os tons ajustados, segue com a logo em anexo" (logo oficial, Manual da Marca v1.0), "Usar list-sessions → 401 (Recomendado)", "Pular → Abrir menu → logo → conta (Recomendado)" (revisão do plano; aprovação original: "Sim")

## Problem Statement

A `000a` deixou o servidor pronto, mas `apps/web` ainda não tem nenhuma tela: não há tokens, casca,
componentes de feedback nem cliente de API. Toda feature com tela do P0 (`015`, `001`, `028a` em diante)
começa montando a página dentro da `CascaAplicacao` e avisando o usuário pelos mesmos componentes.
O design system novo (AD-005) existe só no papel. O prazo é 15/01/2027.

## Goals

- [ ] Uma feature nova cria a página dela dentro da casca do aluno ou do Admin, liga o item do menu com uma linha e já nasce com sessão e papel conferidos.
- [ ] Toda mensagem ao usuário sai por `useFeedback`, `Aviso`, `EstadoVazio` ou `EstadoErro`, com texto do catálogo; nenhum componente usa cor fora dos tokens.
- [ ] O app é instalável como PWA no Chrome, no Edge e no Safari iOS.
- [ ] Aluno e admin usam a plataforma em tema claro ou escuro, seguindo o sistema ou a escolha feita no menu da conta.

## Out of Scope

| Feature | Reason |
| --- | --- |
| Telas de login (`/admin/login`, login Google do aluno) | `req-015-auth-admin` e `req-001-login-google-lgpd`. Aqui, sem sessão, a casca manda para `/` |
| Conteúdo das páginas (Tela Inicial, Raio-X…) | Cada feature do roteiro. Aqui só existem `/inicio` e `/admin`, com o título da área |
| Busca global, sineta, Ajuda e "Minha Assinatura" funcionando | `REQ-014`, `REQ-028`, `REQ-012`. Entram ocultos na lista única de disponibilidade (Q4) |
| Landing pública em `/` | `req-028a-landing-legal-faq`. A `000b` só acrescenta à página atual de `/` o `Aviso` do motivo (CASCA-45) |
| Uso offline e service worker | NFR-010 pede "PWA instalável (sem offline)"; a PRD põe o offline fora do escopo (§3) |
| Cabeçalho `Idempotency-Key` no `apiCliente` | Nenhum endpoint lê a chave ainda. Entra com o primeiro que precisar dela (`011b`) |
| Dispensa de `Aviso` lembrada pelo servidor | Nenhum aviso persistente existe ainda; a primeira feature que tiver um decide onde guardar |
| Sentry no navegador | Não faz parte da `000b` no roteiro (NFR-011 fica para quem ligar o front ao Sentry) |
| Símbolo oficial nos ícones do PWA | Q5: monograma "K" provisório até chegar o símbolo em alta resolução; a barra superior já usa o logo oficial (Q13) |
| Tema guardado na conta do aluno, valendo em todos os aparelhos | Q16: a escolha fica no navegador |
| Componentes do catálogo que esta feature não usa (`Botao` em todas as variantes, `Modal`, `TabelaDados`…) | Regra da `kofi-cacd`: cada componente nasce na primeira spec que precisa dele |

---

## Must never

| # | Must never | Criterion |
| --- | --- | --- |
| N1 | Login de aluno ver uma página do `/admin` | CASCA-20 |
| N2 | Visitante sem sessão, ou usuário com `ativo = false`, ver a casca | CASCA-18 |
| N3 | Item de menu levar a uma página que não existe | CASCA-08 |
| N4 | Código técnico, status HTTP ou texto cru do servidor aparecer ao usuário numa mensagem | CASCA-33, CASCA-45 |
| N5 | "Alice", "Elora", "nós", "folhas", "Atlas" ou "Âncoras" aparecer na interface do aluno | CASCA-34 |
| N6 | Componente usar cor hexadecimal ou valor arbitrário do Tailwind | CASCA-03 |
| N7 | Um par de texto e fundo dos tokens ficar abaixo do contraste mínimo do WCAG AA, em qualquer um dos dois temas | CASCA-47 |

## External behavior

| Behavior relied on | Verified by | Evidence |
| --- | --- | --- |
| Chrome (e Chromium) considera o site instalável com HTTPS (ou `localhost`), manifest com `name` ou `short_name`, ícones de 192 e 512px, `start_url`, `display` em `standalone`/`fullscreen`/`minimal-ui` e `prefer_related_applications` ausente ou `false`. Service worker não é exigido | doc | https://web.dev/articles/install-criteria ; https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable (lidos em 2026-12-22) |
| Safari iOS instala pelo menu Compartilhar ("Adicionar à Tela de Início"); no iOS 16.3 e anteriores, só pelo Safari. Firefox desktop não instala PWA por manifest | doc | https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable (2026-12-22) |
| `app/manifest.ts` do Next 16 é servido em `/manifest.webmanifest`; o `<link rel="manifest">` sai de `metadata.manifest` | doc + sandbox | https://nextjs.org/docs/app/api-reference/file-conventions/metadata/manifest ; 2026-12-22: lido em `next/dist/lib/metadata/get-metadata-route.js` (`/manifest` → `.webmanifest`) e `metadata-elements.js` (link a partir de `metadata.manifest`) do Next 16.5.3 |
| `next/font/google` baixa a fonte no build e a serve junto com o app; o navegador não chama o Google. A opção `variable` expõe a fonte numa variável CSS | doc | https://nextjs.org/docs/app/api-reference/components/font (2026-12-22) |
| No Tailwind v4, `--color-*: initial` dentro de `@theme` remove a paleta padrão e suas classes (`bg-red-500`). `--font-*`, `--text-*`, `--radius-*`, `--shadow-*` e `--container-*` geram `font-*`, `text-*`, `rounded-*`, `shadow-*` e `max-w-*` | doc | https://tailwindcss.com/docs/theme (2026-12-22) |
| `getSession` do Better Auth 1.7.31 lê a sessão do banco a cada chamada e devolve `papel` e `ativo` do usuário | test | `apps/web/servidor/rotas/rota.integration.test.ts` (BASE-31 a BASE-34, req-000a) |
| `prefers-color-scheme` (`light`/`dark`) e o evento `change` de `MediaQueryList` estão em todos os navegadores atuais (Baseline desde 2020); `color-scheme` ajusta barras de rolagem e controles nativos (Baseline desde 2022) | doc | https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-color-scheme ; https://developer.mozilla.org/en-US/docs/Web/API/MediaQueryList/change_event ; https://developer.mozilla.org/en-US/docs/Web/CSS/color-scheme (lidos em 2026-12-22) |
| No Tailwind 4.3.5, `@custom-variant dark (&:where([data-tema="escuro"], [data-tema="escuro"] *))` gera `dark:` para esse seletor, e redefinir `--color-*` em `[data-tema="escuro"]` troca o valor que as classes leem por `var()` | sandbox | 2026-12-22: `compile` de `@tailwindcss/node` 4.3.5 gerou `.dark\:bg-fundo:where([data-tema="escuro"], …)` e `.bg-fundo { background-color: var(--color-fundo) }` |
| `POST /api/auth/sign-out` do Better Auth 1.7.31 apaga a sessão e limpa o cookie | sandbox | 2026-12-22: lido em `better-auth/dist/api/routes/sign-out.mjs` (1.7.31). O teste CASCA-11 chama o endpoint de verdade |

## Assumptions & Open Questions

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Rotas dos itens de menu | `/inicio`, `/raio-x`, `/cronograma`, `/questoes`, `/simulados`, `/flashcards`, `/idiomas`, `/discursivas`, `/atualidades`, `/caderno` | Nomes das pastas em `roteiro-onda-1.md` §4 | y - fato do roteiro |

**Open questions:** none - all resolved or logged above.

## Answers

- Q1 Responsividade: "Desktop-first em tudo" - AD-006; criteria CASCA-13, CASCA-16
- Q2 Menu do aluno: "Os 10 do DESIGN.md (Recomendado)" - AD-007; criteria CASCA-07, CASCA-09
- Q3 Acesso à casca: "Sim, já na 000b (Recomendado)" - criteria CASCA-18, CASCA-19, CASCA-20, CASCA-21
- Q4 Barra superior: "Só o que funciona (Recomendado)" - AD-007; criteria CASCA-06, CASCA-14
- Q5 Logo e ícones do PWA: "Monograma "K" provisório (Recomendado)" - criteria CASCA-42, CASCA-44; Out of Scope
- Q6 Catálogo de mensagens: "Arquivo único" - criterion CASCA-32
- Q7 Textos da casca que a PRD não traz: "Aprovo os textos (Recomendado)" - criteria CASCA-06, CASCA-11, CASCA-13, CASCA-15, CASCA-16, CASCA-33
- Q8 Menu do Admin: "Aprovo a lista (Recomendado)" - criterion CASCA-17
- Q9 401 recebido pelo navegador: "Vai para / e mostra o problema que o levou pra lá." - criteria CASCA-39, CASCA-45
- Q10 Must never: "Aprovo a lista (Recomendado)" - criteria CASCA-03, CASCA-08, CASCA-18, CASCA-20, CASCA-33, CASCA-34, CASCA-45 (Must never N1 a N6)
- Q11 Revisão do plano, CASCA-11 (o Better Auth responde `200` com `null` em `get-session` sem sessão): "Usar list-sessions → 401 (Recomendado)" - criteria CASCA-11
- Q12 Revisão do plano, ordem do Tab abaixo de 768px: "Pular → Abrir menu → logo → conta (Recomendado)" - criteria CASCA-15
- Q13 Manual da Marca v1.0 (tons ajustados por contraste e logo da barra superior): "Mantém os tons ajustados, segue com a logo em anexo" - criteria CASCA-06
- Q14 Modo escuro, quando entra: "Já na req-000b (Recomendado)" - AD-009; criteria CASCA-46, CASCA-47, CASCA-48, CASCA-49, CASCA-50
- Q15 Modo escuro, como o aluno escolhe: "Sistema + manual (Recomendado)" - AD-009; criterion CASCA-48
- Q16 Modo escuro, onde a escolha fica: "No navegador (Recomendado)" - AD-009; criteria CASCA-48, CASCA-49; Out of Scope
- Q17 Modo escuro, base de cor: "Petróleo (Recomendado)" - AD-009; criteria CASCA-46, CASCA-47, CASCA-50

## User Stories

### P1: Tokens e fontes ⭐ MVP

**User Story**: Como dev do Kofi, quero os tokens do design system no Tailwind e as fontes carregadas, para escrever telas só com classes do Kofi.

**Why P1**: Toda tela usa as classes; sem elas, cada feature inventaria cores.

**Acceptance Criteria**:

1. **CASCA-01** The system SHALL define in `packages/ui/src/estilos/tokens.css` every token of `front-design-system.md` §8, so that the Tailwind build generates `bg-primaria`, `text-texto`, `text-texto-apagado`, `border-borda`, `rounded-cartao`, `rounded-controle`, `shadow-flutuante`, `max-w-conteudo`, `max-w-leitura`, `text-corpo` and `text-display`.
2. **CASCA-02** IF a class from the default Tailwind palette (`bg-blue-600`, `text-gray-500`) is used THEN the Tailwind build SHALL generate no rule for it.
3. **CASCA-03** IF a `.tsx` file under `apps/web` or `packages/ui` contains a hexadecimal color, an `rgb(`/`hsl(` color or a Tailwind arbitrary value (`p-[13px]`, `text-[#2A9674]`) THEN `pnpm lint` SHALL fail and print `arquivo:linha`.
4. **CASCA-04** The root layout SHALL load Source Sans 3 and Source Serif 4 through `next/font/google` and SHALL apply `font-sans` and `text-texto` on a `fundo` background to the page body.

**Independent Test**: compilar um CSS de exemplo com o Tailwind e conferir as classes; rodar o lint sobre exemplos com e sem hexadecimal.

---

### P1: Casca do aluno ⭐ MVP

**User Story**: Como aluno logado, quero um menu e uma barra superior fixos em toda página, para chegar a qualquer área em um clique.

**Why P1**: É a moldura de todas as telas do aluno.

**Acceptance Criteria**:

1. **CASCA-05** WHEN an aluno with a valid session opens `/inicio` THEN the system SHALL render the student casca with the heading "Tela Inicial" in the content area.
2. **CASCA-06** The student top bar SHALL show the official horizontal logo (image /marca/kofi-concursos-horizontal.png, 32px high, alternative text "Kofi Concursos") linking to `/inicio` and the account menu button labelled "Menu da conta", and nothing else while the search, the bell and Help are unavailable.
3. **CASCA-07** The student side menu SHALL hold these 10 items, in this order, with these labels and routes: Tela Inicial `/inicio`, Raio-X do Edital `/raio-x`, Cronograma `/cronograma`, Questões `/questoes`, Simulados `/simulados`, Flashcards `/flashcards`, Idiomas & Lit IA `/idiomas`, Discursivas IA `/discursivas`, Atualidades `/atualidades`, Meu Caderno `/caderno`.
4. **CASCA-08** WHILE an item is marked unavailable in the single availability list THEN the side menu SHALL NOT render it; in this feature only Tela Inicial is available.
5. **CASCA-09** WHERE Raio-X do Edital, Cronograma or Meu Caderno is visible, the side menu SHALL show the `Selo` "Grátis" next to it.
6. **CASCA-10** WHEN the current path is an item's route or a path below it THEN that item SHALL carry `aria-current="page"` and no other item SHALL.
7. **CASCA-11** WHEN the aluno uses "Sair" in the account menu THEN the system SHALL call `POST /api/auth/sign-out`, navigate to `/`, and the old session cookie SHALL then get `401` from `/api/auth/list-sessions`.
8. **CASCA-12** The account menu SHALL show the user's `nome`; IF `nome` is empty THEN it SHALL show the user's e-mail.
9. **CASCA-13** WHEN the aluno uses "Abrir menu" (shown below 768px) THEN the system SHALL open the side menu as a panel with the same visible items, and "Fechar menu", Esc or choosing an item SHALL close it.
10. **CASCA-14** WHILE the search, the bell or Help is marked unavailable in the availability list THEN the top bar SHALL NOT render it.
11. **CASCA-15** The first Tab stop of every casca page SHALL be the link "Pular para o conteúdo", which moves focus to the content area; from 768px wide, the following Tab stops SHALL be the logo, the visible menu items in order and the account menu button; below 768px, they SHALL be "Abrir menu", the logo and the account menu button.

**Independent Test**: entrar como aluno de teste, abrir `/inicio` e ver a casca com Tela Inicial ativa; usar "Sair" e voltar para `/`.

---

### P1: Casca do Admin ⭐ MVP

**User Story**: Como admin, quero a minha própria casca, separada da do aluno, para as telas do painel nascerem prontas.

**Why P1**: `015` e as telas do Admin do M1 montam dentro dela.

**Acceptance Criteria**:

1. **CASCA-16** WHEN an admin with a valid session opens `/admin` THEN the system SHALL render the Admin casca with the heading "Painel administrativo", and below 1280px SHALL show the `Aviso` with title "Tela pequena para o Admin" and text "O painel administrativo foi feito para telas a partir de 1280px." above the content, without hiding it.
2. **CASCA-17** The Admin side menu SHALL hold these 16 items, in this order, each hidden while unavailable in the availability list (all of them in this feature): Administradores, Concursos, Raio X (renomeado de "Árvore de Assuntos" pela AD-015), Questões, Conteúdos, Atualidades, Simulados, Alertas, Alunos, Pedidos LGPD, Planos e Vouchers, NPS, Métricas, Configurações, Bancas e Editais, Feriados; it SHALL NOT show any student item.

**Independent Test**: entrar como admin de teste, abrir `/admin` e ver a casca do Admin.

---

### P1: Acesso às páginas por sessão e papel ⭐ MVP

**User Story**: Como dono do Kofi, quero que só quem tem sessão veja a casca, e cada papel só a sua área, para o `/admin` nunca abrir para um aluno.

**Why P1**: Q3; protege o Admin antes da `015`.

**Acceptance Criteria**:

1. **CASCA-18** IF a student-area page is requested without a valid session (no cookie, a deleted session, or a user with `ativo = false`) THEN the system SHALL redirect to `/` and SHALL NOT render the casca.
2. **CASCA-19** IF an `/admin` page is requested without a valid session THEN the system SHALL redirect to `/`.
3. **CASCA-20** IF an aluno requests an `/admin` page THEN the system SHALL redirect to `/inicio` and SHALL NOT render any part of the Admin casca.
4. **CASCA-21** IF an admin requests a student-area page THEN the system SHALL redirect to `/admin`.
5. **CASCA-22** The system SHALL take the role used by CASCA-20 and CASCA-21 from the server session only; a `papel` sent in the query string, a header or a cookie other than the session cookie SHALL NOT change the result.

**Independent Test**: pedir `/inicio` e `/admin` sem cookie, com cookie de aluno e com cookie de admin, e conferir os redirecionamentos.

---

### P1: Feedback ao usuário ⭐ MVP

**User Story**: Como aluno, quero mensagens claras e sempre no mesmo lugar, para saber o que aconteceu e o que fazer.

**Why P1**: `front-feedback.md` proíbe qualquer outro canal; as features seguintes só chamam estes.

**Acceptance Criteria**:

1. **CASCA-23** WHEN a component calls `feedback.sucesso(chave)` THEN the system SHALL show a toast with the catalog text for `chave`, with `role="status"`, closed after 4 s; `feedback.informacao` SHALL behave the same, and `feedback.aviso` SHALL close after 6 s.
2. **CASCA-24** WHEN a component calls `feedback.erro(chave)` THEN the toast SHALL have `role="alert"` and SHALL stay until the user closes it.
3. **CASCA-25** WHILE 3 toasts are visible, a new one SHALL NOT raise the visible count above 3.
4. **CASCA-26** WHEN the same `chave` is shown again while its toast is visible THEN only one toast for that `chave` SHALL be visible.
5. **CASCA-27** WHEN a component calls `feedback.desfazivel(chave, { aoDesfazer })` and the user uses "Desfazer" THEN `aoDesfazer` SHALL run once and the toast SHALL close.
6. **CASCA-28** WHEN `feedback.erro(chave, { acao })` is shown and the user uses the action THEN `acao.aoClicar` SHALL run once.
7. **CASCA-29** The `Aviso` component SHALL render one of the types `informacao`, `sucesso`, `aviso` or `perigo`, each with its icon, a title, a text and at most one action link; WHERE it is `dispensavel`, "Fechar" SHALL hide it until the page is opened again.
8. **CASCA-30** The `EstadoVazio` component SHALL render an icon, a title, one sentence and exactly one action.
9. **CASCA-31** The `EstadoErro` component SHALL render what failed and the button "Tentar novamente", and using it SHALL call the retry function once.
10. **CASCA-32** The single catalog `packages/ui/src/mensagens/catalogo.ts` SHALL hold one key for each code in `CODIGOS_ERRO` plus `falha_rede` and `erro_inesperado`; IF a code of `CODIGOS_ERRO` has no key THEN `pnpm typecheck` SHALL fail.
11. **CASCA-33** WHEN `mensagemDoErro` receives an error whose code has a catalog key THEN it SHALL return that entry; IF the code is missing or unknown THEN it SHALL return `erro_inesperado`, whose text is "Algo deu errado. Tente novamente.", and the returned text SHALL never contain the code, a status number or the server's own message.
12. **CASCA-34** The system SHALL keep every catalog text and every menu label free of "Alice", "Elora", "nós", "folhas", "Atlas" and "Âncoras".

**Independent Test**: uma página de teste chama cada canal e confere o que aparece.

---

### P1: Cliente de API ⭐ MVP

**User Story**: Como dev do Kofi, quero uma única função para chamar a API do navegador, para todo erro virar a mesma mensagem.

**Why P1**: `frontend.md` regra 4 e dados; as features do M1 já chamam a API.

**Acceptance Criteria**:

1. **CASCA-35** WHEN `apiCliente` receives a 2xx JSON response THEN it SHALL return the body parsed by the Zod schema it was given.
2. **CASCA-36** IF the response is not 2xx and its body is `{ erro: { codigo } }` THEN `apiCliente` SHALL throw `ErroApi` with that `codigo` and the HTTP status.
3. **CASCA-37** IF the response is not 2xx and its body is not in that format, or a 2xx body fails the schema, THEN `apiCliente` SHALL throw `ErroApi` with `codigo` `erro_inesperado`.
4. **CASCA-38** IF the request fails without a response (network down) THEN `apiCliente` SHALL throw `ErroApi` with `codigo` `falha_rede`.
5. **CASCA-39** IF the response is `401` THEN `apiCliente` SHALL navigate to `/?motivo=nao_autenticado` besides throwing `ErroApi`.
6. **CASCA-40** WHEN `apiCliente` sends a method other than GET with a body THEN it SHALL send the body as JSON with `Content-Type: application/json`, and every request SHALL go to the same origin with the session cookie.
7. **CASCA-41** The data provider (`@tanstack/react-query`) SHALL NOT retry a query that failed with an `ErroApi` other than `falha_rede`, and SHALL retry a `falha_rede` failure once.
8. **CASCA-45** WHEN `/` is opened with `motivo` equal to a catalog key THEN the page SHALL show an `Aviso` with that key's text (for `nao_autenticado`: "Entre na sua conta para continuar."); IF `motivo` is not a catalog key THEN the page SHALL show no `Aviso` and SHALL NOT print the received value.

**Independent Test**: chamar `apiCliente` contra respostas simuladas (2xx, erro do Kofi, HTML, rede caída, 401) e abrir `/?motivo=nao_autenticado`.

---

### P2: PWA instalável

**User Story**: Como aluno, quero instalar o Kofi na tela inicial do celular e do computador, para abrir como um app.

**Why P2**: NFR-010; não bloqueia as features seguintes.

**Acceptance Criteria**:

1. **CASCA-42** WHEN `/manifest.webmanifest` is requested THEN the system SHALL return `name` "Kofi CACD", `short_name` "Kofi", `start_url` `/inicio`, `display` `standalone`, `lang` `pt-BR`, `theme_color` `#0B282E`, `background_color` `#FFFFFF`, PNG icons of 192px and 512px plus one 512px icon with `purpose` `maskable`, and no `prefer_related_applications`.
2. **CASCA-43** The system SHALL give every page `<link rel="manifest" href="/manifest.webmanifest">` and an `apple-touch-icon` of 180px.
3. **CASCA-44** The system SHALL serve each icon file the manifest and the pages reference, at the size in pixels they declare.

**Independent Test**: pedir o manifest e os ícones ao app rodando; instalar pelo Chrome em `localhost`.

---

### P2: Tema claro e escuro

**User Story**: Como aluno ou admin, quero usar a plataforma em tema claro ou escuro, seguindo o meu sistema ou a minha escolha, para estudar com conforto a qualquer hora.

**Why P2**: pedido do dono (Q14); os tokens nascem nesta feature, então o tema escuro custa menos agora.

**Acceptance Criteria**:

1. **CASCA-46** The system SHALL define in `packages/ui/src/estilos/tokens.css`, under `[data-tema="escuro"]`, a Petróleo-based dark value for every semantic color token of `front-design-system.md` (surfaces, borders, text, primary action, accents, states, heat map, highlights and charts), and the Tailwind build SHALL generate the `dark:` variant for `[data-tema="escuro"]`.
2. **CASCA-47** The system SHALL keep every text and background pair that `front-design-system.md` lists at or above its minimum contrast, in the light and in the dark theme, read from `tokens.css`: 4.5:1 for text, 3:1 for `borda-campo`, `progresso`, accent bases and chart colors.
3. **CASCA-48** WHEN the user chooses "Claro", "Escuro" or "Sistema" under "Tema" in the account menu THEN the system SHALL apply it to the open page without reloading and SHALL save it in the browser; WHILE "Sistema" is chosen, the theme SHALL follow `prefers-color-scheme`, also when it changes with the page open.
4. **CASCA-49** WHEN a page loads THEN a script in the `<head>` SHALL set `data-tema` and `color-scheme` on `<html>` before the first paint, from the saved choice, or from `prefers-color-scheme` when no valid choice is saved.
5. **CASCA-50** WHILE the dark theme is on, the top bar SHALL show the dark version of the logo (/marca/kofi-concursos-horizontal_dark.png) in place of the light one.

**Independent Test**: abrir `/inicio` com o sistema no escuro e ver a casca escura sem piscar; trocar o tema no menu da conta e recarregar.

---

## Differences from the source

| Source shows | Product shows | Confirmed |
| --- | --- | --- |
| PRD NFR-015: área do aluno mobile-first | Aluno e Admin desktop-first, funcionando a partir de 360px | y - AD-006 |
| Protótipo: menu com 3 grupos e 12 itens, com "Apostilas" e "Mapa de Incidência" | Menu plano com os 10 itens de CASCA-07 | y - AD-007 |
| Manual da Marca v1.0: área logada em branco (`#FFFFFF`) e Petróleo Tint (`#F4F7F6`); design system: "Só modo claro na Onda 1" | Tema claro e tema escuro em Petróleo, à escolha do usuário (CASCA-46 a CASCA-50) | y - AD-009 |
| Protótipo: barra superior com breadcrumb, "Edital CACD 2026 · 389 tópicos e subtópicos", "Ver tutorial desta área", "Aluno autenticado" e "Sair" | Logo e menu da conta com "Sair" (CASCA-06) | y - AD-007 |

## Sources

- `docs/engenharia/PRD_Kofi_CACD_v2.1.md` — NFR-009 (acessibilidade), NFR-010 (navegadores e PWA sem offline), NFR-013 (pt-BR), NFR-015 (responsividade, ver AD-006); REQ-003 (selo Grátis do Raio-X na barra lateral); Parte 1 §3 (offline fora do escopo); REQ-015 a REQ-031 (áreas do Admin).
- `docs/engenharia/roteiro-onda-1.md` — entrega da `000b`, pastas de cada área (§4) e lista única para itens de menu sem tela (§4, "Arquivos que os dois usam").
- `.agents/skills/kofi-cacd/references/front-design-system.md`, `front-componentes-e-layout.md` (§2 catálogo, §7 estados, §9 casca), `front-feedback.md`, `frontend.md` — design system e canais de feedback.
- `.specs/STATE.md` — AD-005 (design system), AD-006 (desktop-first), AD-007 (casca segue as premissas do dono, não o protótipo), AD-008 (Manual da Marca v1.0), AD-009 (tema claro e escuro).
- Manual da Marca Kofi v1.0 (PDF do dono, fora do repositório) — logo, paleta e regras de uso de cor (AD-008).
- `docs/engenharia/04_Prototipo_Interativo_Kofi_CACD_ABRA_AQUI.html` — superado para a casca pela AD-007; não há captura dele nesta feature.
- `packages/core/src/erros.ts` (`CODIGOS_ERRO`) e `apps/web/servidor/rotas/rota.ts` (formato `{ erro: { codigo, mensagem } }`) — req-000a.
