# req-000b-casca-e-design-system Design

**Spec**: `.specs/features/req-000b-casca-e-design-system/spec.md`
**Status**: Draft
**Reviewed**: review.md

---

## Architecture Overview

Abordagem escolhida pelo dono ("proxy.ts com getSession (Recomendado)"): um único `proxy.ts` decide o
acesso de toda página, inclusive na navegação interna (RSC), consultando a sessão no banco. A decisão
fica numa função de `apps/web/servidor/acesso/`, que os testes de integração alcançam; o `proxy.ts` só a
chama e transforma o resultado em resposta. Os layouts de cada área leem a sessão de novo, só para o nome
na casca. As APIs continuam conferindo por conta própria em `rotaAluno`/`rotaAdmin` (req-000a).

```mermaid
sequenceDiagram
    participant N as Navegador
    participant P as proxy.ts
    participant D as decidirAcessoPagina
    participant BA as Better Auth getSession
    participant L as layout da área
    N->>P: GET /inicio (ou RSC da navegação interna)
    P->>D: caminho + headers
    D->>BA: getSession(headers)
    BA-->>D: sessão + papel + ativo, ou null
    alt rota pública
        D-->>P: seguir
    else sem sessão ou ativo=false
        D-->>P: redirecionar "/"
    else papel não é o da área
        D-->>P: redirecionar "/admin" ou "/inicio"
    else
        D-->>P: seguir
    end
    P-->>N: redirect 307, ou segue para a página
    L->>BA: getSession (nome e e-mail para a casca)
```

```mermaid
flowchart LR
    subgraph ui[packages/ui]
      tokens[estilos/tokens.css] --> prim[primitivos shadcn]
      prim --> comp[componentes: CascaAplicacao, Selo, Botao, Aviso, EstadoVazio, EstadoErro]
      cat[mensagens/catalogo.ts] --> fb[feedback/useFeedback + ProvedorFeedback]
      cat --> mde[mensagens/mensagem-do-erro.ts]
    end
    subgraph web[apps/web]
      nav[navegacao/itens.ts + disponibilidade.ts] --> lay["app/(aluno)/layout e app/admin/layout"]
      comp --> lay
      api[cliente/api-cliente.ts] --> mde
      prov[app/provedores.tsx] --> fb
      prov --> rq[cliente/provedor-dados.tsx]
      proxy[proxy.ts] --> dec[servidor/acesso/decidir-acesso-pagina.ts]
    end
```

**Onde as regras rodam.** Toda regra que muda o que o usuário vê fica numa função pura ou de servidor
com teste: quem acessa (`decidirAcessoPagina`, integração), quais itens aparecem (`visiveis`,
unidade), qual texto aparece (`mensagemDoErro`, unidade), o que o `apiCliente` lança (unidade). Os
componentes só exibem o que recebem.

---

## Code Reuse Analysis

### Existing Components to Leverage

| Component | Location | How to Use |
| --- | --- | --- |
| `obterAuth().api.getSession` | `apps/web/servidor/auth/auth.ts` | Sessão do banco com `papel` e `ativo`, em `decidirAcessoPagina` e nos layouts |
| Ordem sessão → ativo → papel | `apps/web/servidor/rotas/rota.ts:74-79` | Mesma regra nas páginas: `ativo === false` vale como sem sessão |
| `CODIGOS_ERRO`, `CodigoErro` | `packages/core/src/erros.ts` | Chaves e textos dos erros da API no catálogo (o texto é escrito uma vez, no core) |
| `entrarComo`, `usarAmbienteWebDeTeste`, `pedido`, `cookiesDe` | `apps/web/teste/` | Sessões de aluno e admin reais nos testes de integração do acesso e do "Sair" |
| Teste de ferramenta com exemplo | `ferramentas/lint.test.ts`, `ferramentas/erros-tipos.test.ts` | Mesmo padrão para a regra de cor solta (CASCA-03) e para o catálogo incompleto (CASCA-32) |
| `layout.test.tsx` | `apps/web/app/layout.test.tsx` | Estende o teste do layout raiz para as fontes (CASCA-04), mantendo BASE-52 sem mudar sua asserção: as variáveis das fontes vão no `<body>`, não no `<html>`, e o teste faz `vi.mock('next/font/google')` devolvendo `{ variable, className }` (o módulo real só existe dentro do compilador do Next) |

### Integration Points

| System | Integration Method |
| --- | --- |
| Better Auth | `getSession({ headers })` no proxy e nos layouts; `POST /api/auth/sign-out` pelo `apiCliente` no "Sair" |
| Tailwind v4 | `@tailwindcss/postcss` no Next; `app/globals.css` importa `tokens.css` e declara `@source` de `packages/ui/src` |
| Next 16 | `proxy.ts`, `app/manifest.ts`, `next/font/google`, `next/og` (`ImageResponse`) para os ícones |
| Banco | Nenhuma mudança de schema. Só leitura de `sessoes` e `usuarios` via Better Auth |

---

## Components

### Tokens e estilos

- **Purpose**: os tokens de `front-design-system.md` §8 como tema do Tailwind (CASCA-01, CASCA-02).
- **Location**: `packages/ui/src/estilos/tokens.css`; `apps/web/app/globals.css`; `apps/web/postcss.config.mjs`.
- **Interfaces**: `tokens.css` tem `@theme { --color-*: initial; ...cores, texto, raio, sombra, container }` e `@theme inline { --font-sans: var(--fonte-source-sans), ...; --font-serifada: var(--fonte-source-serif), ... }` (as fontes precisam de `inline` porque a variável vem do `next/font` no `<body>`). `globals.css`: `@import 'tailwindcss'; @import '@kofi/ui/estilos/tokens.css'; @source '../../../packages/ui/src';`. O `<body>` do layout raiz leva as variáveis das fontes e as classes `font-sans text-texto bg-fundo`.
- **Dependencies**: `tailwindcss`, `@tailwindcss/postcss`; `@tailwindcss/node` só no teste.
- **Reuses**: valores de `front-design-system.md` §8, sem cópia: o arquivo de doc passa a dizer que o `tokens.css` é a fonte e mostra só o trecho (ajuste de doc no mesmo commit da S1).

### Como o `apps/web` consome o `packages/ui`

Segue AD-003 (`tsc -b` para `dist`), sem `transpilePackages`:
- `packages/ui/tsconfig.json` acrescenta `"jsx": "react-jsx"`, `"lib": ["ES2023", "DOM", "DOM.Iterable"]`, `"module": "ESNext"`, `"moduleResolution": "Bundler"` e exclui `src/**/*.test.tsx`. O `tsc` preserva a diretiva `'use client'` no topo de cada arquivo emitido.
- `packages/ui/package.json`: `exports` ganha `"./estilos/tokens.css": "./src/estilos/tokens.css"` (CSS não passa pelo `tsc`; o `@import` do Tailwind resolve pelo `exports`). Componentes, feedback, mensagens e `cn` saem do `"."` (`src/index.ts`), já existente. `react`, `react-dom` e `next` como `peerDependencies` (com as mesmas versões fixas em `devDependencies`), `@types/react` em `devDependencies`, e as bibliotecas da tabela abaixo em `dependencies`.
- `apps/web/package.json` ganha `"@kofi/ui": "workspace:*"`. O `next build` lê `dist/`, que o `tsc -b` da raiz gera antes (`package.json` raiz, script `build`); os testes leem `src/` pela condição `kofi-fonte`.

### `cn`

- **Purpose**: juntar classes resolvendo conflitos do Tailwind.
- **Location**: `packages/ui/src/utilitarios/cn.ts`.
- **Interfaces**: `cn(...entradas: ClassValue[]): string` = `twMerge(cx(...))` (`cx` do `class-variance-authority`, sem `clsx`). O `twMerge` é configurado com `extendTailwindMerge` para conhecer as classes de texto do Kofi (`text-corpo`, `text-meta`…) como tamanho, senão ele as confunde com cor.
- **Dependencies**: `class-variance-authority`, `tailwind-merge`.

### Primitivos (shadcn)

- **Purpose**: base acessível de menu suspenso, painel lateral e dica. O toast usa o `sonner` direto em `feedback/`.
- **Location**: `packages/ui/src/primitivos/{menu-suspenso,painel,dica}.tsx`.
- **Interfaces**: cópias do shadcn adaptadas aos tokens (sem cor da paleta padrão; variáveis CSS em `(--radix-…)` no lugar de `[--radix-…]`, para passar CASCA-03). Só os 3 que esta feature usa.
- **Dependencies**: `radix-ui` (DropdownMenu, Dialog, Tooltip), `lucide-react`.

### `Botao` e `Selo`

- **Purpose**: botão e selo do catálogo, nascendo só com o que a casca e o feedback usam.
- **Location**: `packages/ui/src/componentes/botao.tsx`, `selo.tsx`.
- **Interfaces**: `Botao` com `variante: 'primario' | 'secundario' | 'fantasma'` e `asChild` (Slot do Radix, para links). `Selo` com `variante: 'gratis'` (CASCA-09). Outras variantes nascem com a feature que precisar.

### `CascaAplicacao`

- **Purpose**: moldura das páginas do aluno e do Admin (CASCA-05 a CASCA-17).
- **Location**: `packages/ui/src/componentes/casca/{casca-aplicacao,menu-lateral,menu-conta}.tsx` (a barra superior e o painel do celular ficam em `casca-aplicacao`).
- **Interfaces**:
  - `CascaAplicacao({ variante: 'aluno' | 'admin', itens: ItemNavegacao[], recursosTopo: RecursoTopo[], usuario: { nome: string | null; email: string }, aoSair: () => Promise<void>, avisoTopo?: ReactNode, children })`.
  - `ItemNavegacao = { chave: string; rotulo: string; rota: string; icone: LucideIcon; gratis?: boolean }`.
  - Logo: `next/image` com `/marca/kofi-concursos-horizontal.png` (em `apps/web/public`), `alt="Kofi Concursos"`, classe `h-8` (32px), dentro do link para `/inicio` (CASCA-06, AD-008).
  - Item ativo: `usePathname()` de `next/navigation`; `aria-current="page"` quando o caminho é a rota ou começa com `rota + '/'` (CASCA-10). A função `itemAtivo(caminho, itens)` é pura e exportada para teste.
  - Ordem de foco: link "Pular para o conteúdo" (`href="#conteudo"`, visível só com foco) → logo → itens → "Menu da conta" a partir de 768px; abaixo disso, "Pular para o conteúdo" → "Abrir menu" → logo → "Menu da conta" (CASCA-15). O conteúdo fica em `<main id="conteudo" tabIndex={-1}>`. Para essa ordem, o canto da barra com os recursos e o "Menu da conta" vem no DOM depois do menu lateral e é posicionado no topo (`absolute`); o cabeçalho e esse canto levam `data-barra-superior`. O jsdom não aplica media queries: os testes de CASCA-13 e CASCA-15 simulam a largura com `ferramentas/teste/largura-da-tela.ts`, e a visita C1 confere a tela de verdade.
  - Abaixo de 768px, a barra lateral some (`max-md:hidden`) e o botão "Abrir menu" abre o `painel` (Dialog do Radix) com os mesmos itens; Esc, "Fechar menu" e clicar num item fecham (CASCA-13). Entre 768 e 1023px, a barra lateral mostra só ícones, com o rótulo em `aria-label` e na dica.
  - Variante `admin`: o logo leva a `/admin` (no aluno, a `/inicio`); o título "Painel administrativo" é o `h1` de `app/admin/page.tsx`, como "Tela Inicial" no aluno; e `avisoTopo` com o `Aviso` de tela pequena, escondido no desktop e mostrado abaixo de 1280px com `hidden max-xl:block` (`xl` = 1280px no Tailwind, sem valor arbitrário) (CASCA-16).
  - Menu da conta: botão com `aria-label="Menu da conta"` e o nome (ou o e-mail, CASCA-12); item "Sair" chama `aoSair` (CASCA-11).
- **Dependencies**: primitivos, `Botao`, `Selo`, `next/link`, `next/navigation`.
- **Reuses**: layout de `front-componentes-e-layout.md` §9 (barra de 64px, borda 1px, busca em pílula quando existir).

### `Aviso`, `EstadoVazio`, `EstadoErro`

- **Purpose**: canais fixos de `front-feedback.md` (CASCA-29 a CASCA-31).
- **Location**: `packages/ui/src/componentes/{aviso,estado-vazio,estado-erro}.tsx`.
- **Interfaces**: `Aviso({ tipo, titulo, children, acao?: { rotulo, href }, dispensavel? })` (dispensa em estado local do componente); `EstadoVazio({ icone, titulo, frase, acao: { rotulo, href } | { rotulo, aoClicar } })`; `EstadoErro({ oQueFalhou, aoTentarNovamente })`.

### Catálogo e `mensagemDoErro`

- **Purpose**: todos os textos de feedback num arquivo; tradução de erro em texto (CASCA-32 a CASCA-34).
- **Location**: `packages/ui/src/mensagens/catalogo.ts`, `mensagem-do-erro.ts`.
- **Interfaces**:
  - `type Mensagem = { tipo: 'sucesso' | 'informacao' | 'aviso' | 'erro'; titulo?: string; texto: string }`.
  - `type ChaveErroCliente = CodigoErro | 'falha_rede' | 'erro_inesperado'`.
  - `MENSAGENS` declarado com `satisfies Record<ChaveErroCliente, Mensagem> & Record<string, Mensagem>`: faltar um código de `CODIGOS_ERRO` quebra o typecheck (CASCA-32). Os textos dos códigos vêm de `CODIGOS_ERRO[c].mensagem`, sem repetir.
  - `type ChaveMensagem = keyof typeof MENSAGENS`; `ehChaveMensagem(valor: string): valor is ChaveMensagem`.
  - `chaveDoErro(erro: unknown): ChaveErroCliente`: lê só `erro.codigo` quando é objeto com `codigo` string que seja chave de `MENSAGENS` entre as `ChaveErroCliente`; qualquer outra coisa, inclusive código desconhecido, devolve `'erro_inesperado'`. `mensagemDoErro(erro) = MENSAGENS[chaveDoErro(erro)]` (CASCA-33).
- **Dependencies**: `@kofi/core` (`CODIGOS_ERRO`, `CodigoErro`).

### `useFeedback` e `ProvedorFeedback`

- **Purpose**: toasts (CASCA-23 a CASCA-28).
- **Location**: `packages/ui/src/feedback/{use-feedback.tsx,provedor-feedback.tsx}`.
- **Interfaces**: `useFeedback(): { sucesso(chave), informacao(chave), aviso(chave), erro(chave, { acao? }), desfazivel(chave, { aoDesfazer }) }`. Cada chamada vira `toast.custom(render, { id: chave, duration })` do sonner, com o nosso markup (`role="status"` ou `role="alert"`, ícone, texto do catálogo, ação). `id = chave` faz a mesma chave substituir o toast visível (CASCA-26). Durações: 4000, 4000, 6000, `Infinity` (erro) e 6000 (desfazível). `ProvedorFeedback` monta `<Toaster position="bottom-right" visibleToasts={3} />` sem estilo próprio do sonner (CASCA-25). Os dois são os únicos arquivos que importam `sonner`.

### Navegação e disponibilidade

- **Purpose**: a lista dos itens e a lista única do que já está disponível (CASCA-07, CASCA-08, CASCA-14, CASCA-17).
- **Location**: `apps/web/navegacao/itens.ts`, `apps/web/navegacao/disponibilidade.ts`.
- **Interfaces**:
  - `ITENS_ALUNO` (os 10 de CASCA-07, com ícone lucide e `gratis` em Raio-X, Cronograma e Meu Caderno); `ITENS_ADMIN` (os 16 de CASCA-17, rotas `/admin/admins`, `/admin/concursos`, `/admin/assuntos`, `/admin/questoes`, `/admin/conteudos`, `/admin/atualidades`, `/admin/simulados`, `/admin/alertas`, `/admin/alunos`, `/admin/lgpd`, `/admin/planos`, `/admin/nps`, `/admin/metricas`, `/admin/configuracoes`, `/admin/editais`, `/admin/feriados`, das pastas do roteiro §4); `RECURSOS_TOPO` (`busca`, `sineta`, `ajuda`).
  - `DISPONIVEIS: ReadonlySet<ChaveNavegacao>` = `{'inicio'}`, uma linha por feature.
  - `visiveis(lista, disponiveis = DISPONIVEIS)` (pura), para os itens do menu e os recursos da barra.
  - `ROTAS_PUBLICAS = ['/']` (028a acrescenta as páginas legais).

### Acesso às páginas

- **Purpose**: CASCA-18 a CASCA-22.
- **Location**: `apps/web/servidor/acesso/decidir-acesso-pagina.ts`; `apps/web/proxy.ts`.
- **Interfaces**:
  - `acessoDaArea(area: 'aluno' | 'admin', headers: Headers): Promise<{ tipo: 'seguir'; sessao: SessaoKofi } | { tipo: 'redirecionar'; para: '/' | '/inicio' | '/admin' }>`: `getSession`; `null` ou `ativo === false` → `/`; área `admin` exige `papel === 'admin'` (aluno vai para `/inicio`); área `aluno` exige `papel === 'aluno'` (admin vai para `/admin`). `SessaoKofi` é o retorno não nulo de `getSession`. Usada pelo proxy e pelos layouts.
  - `decidirAcessoPagina(caminho: string, headers: Headers): Promise<{ tipo: 'seguir' } | { tipo: 'redirecionar'; para: '/' | '/inicio' | '/admin' }>`.
  - Ordem: rota pública → `seguir`, sem consultar o banco. Caminho `/admin` ou `/admin/...` → `acessoDaArea('admin')`. Qualquer outro caminho é área do aluno (negação por padrão: uma página nova fica protegida sem ninguém lembrar) → `acessoDaArea('aluno')`.
  - `proxy.ts`: `export async function proxy(req: NextRequest)` → `NextResponse.redirect(new URL(para, req.url))` ou `NextResponse.next()`. `config.matcher` exclui `/api`, `/_next`, `/manifest.webmanifest`, `/icones` e arquivos com extensão.
  - O papel só vem de `getSession`; o proxy não lê query, cabeçalho nem outro cookie (CASCA-22).

### Layouts e páginas

- **Location**: `apps/web/app/layout.tsx` (fontes, `globals.css`, `metadata.manifest`, `Provedores`); `app/provedores.tsx` (cliente: `ProvedorFeedback` + `ProvedorDados`); `app/(aluno)/layout.tsx` + `app/(aluno)/inicio/page.tsx`; `app/admin/layout.tsx` + `app/admin/page.tsx`; `app/(aluno)/_casca/casca-aluno.tsx` e `app/admin/_casca/casca-admin.tsx` (cliente: ligam `CascaAplicacao` aos itens visíveis e ao `sair`); `app/page.tsx` (CASCA-45).
- **Interfaces**: cada layout de área chama `acessoDaArea(area, await headers())` (ver Acesso às páginas), a mesma regra do proxy: sessão, `ativo` e papel da área. Se o resultado for `redirecionar`, `redirect(para)`; senão passa `{ nome, email }` da sessão devolvida à casca. Assim uma requisição que o matcher do proxy não pegue (caminho com ponto) ou uma sessão apagada entre o proxy e o layout nunca renderiza a casca.
- `casca-aluno.tsx` e `casca-admin.tsx` passam à casca o `aoSair` de `useSair()` (`apps/web/cliente/use-sair.ts`), que faz `try { await sair() } catch (erro) { feedback.erro(chaveDoErro(erro)) }`: se o sign-out falhar, o usuário fica na página e vê o toast de erro do catálogo (`falha_rede` ou `erro_inesperado`). Teste com `fetch` rejeitado. `app/page.tsx` continua síncrona (o BASE-52 a renderiza dentro do layout) e põe `<AvisoDoMotivo>` (`app/_publico/aviso-do-motivo.tsx`, cliente) num `<Suspense>`. Ele lê `motivo` com `useSearchParams`; se for chave do catálogo (`ehChaveMensagem`), mostra `<Aviso tipo="informacao">` com o texto do catálogo; senão nada (CASCA-45). O teste de CASCA-45 é próprio, com `useSearchParams` simulado.

### `apiCliente`, `ErroApi`, `ProvedorDados`, `sair`

- **Purpose**: CASCA-35 a CASCA-41 e CASCA-11.
- **Location**: `apps/web/cliente/{api-cliente.ts,provedor-dados.tsx,sessao.ts}`.
- **Interfaces**:
  - `class ErroApi extends Error { codigo: string; status: number | undefined }` (não guarda a mensagem do servidor; um código fora do catálogo vira texto de `erro_inesperado` em `chaveDoErro`).
  - `apiCliente<T>(caminho, { metodo = 'GET', corpo, esquema: z.ZodType<T>, navegar = (url) => window.location.assign(url) }): Promise<T>`. Sempre `credentials: 'same-origin'`; com corpo, `JSON.stringify` + `Content-Type: application/json`. `fetch` rejeitado → `falha_rede`. Não 2xx: lê o corpo com o esquema local `z.object({ erro: z.object({ codigo: z.string() }) })` (não `RespostaErro`, que exige `mensagem`) → `ErroApi` com esse `codigo` (CASCA-36); corpo que não é JSON ou não casa → `erro_inesperado` (CASCA-37). `401` chama `navegar('/?motivo=nao_autenticado')` antes de lançar. 2xx: `esquema.safeParse`, falha → `erro_inesperado`.
  - `ProvedorDados`: `QueryClient` com `retry: (falhas, erro) => erro instanceof ErroApi && erro.codigo === 'falha_rede' && falhas < 1` (CASCA-41).
  - `sair()`: `apiCliente('/api/auth/sign-out', { metodo: 'POST', corpo: {}, esquema: z.object({ success: z.boolean() }) })` e `window.location.assign('/')`.

### Tema claro e escuro

- **Purpose**: CASCA-46 a CASCA-50 (AD-009).
- **Location**: `packages/ui/src/estilos/tokens.css`; `packages/ui/src/tema/{tema.ts,script-tema.ts,use-tema.ts}`; `apps/web/app/layout.tsx`; menu da conta e logo em `componentes/casca/`.
- **Interfaces**:
  - `tokens.css` ganha `@custom-variant dark (&:where([data-tema="escuro"], [data-tema="escuro"] *));`, `:root { color-scheme: light }` e um bloco `[data-tema="escuro"] { color-scheme: dark; --color-…: … }` com os valores da tabela "Tema escuro" de `front-design-system.md` §2. Os tokens de acento ganham `areia-suave`, `areia-base` e `areia-texto` nos dois temas.
  - `tema.ts` (puro): `type PreferenciaTema = 'claro' | 'escuro' | 'sistema'`; `CHAVE_TEMA = 'kofi-tema'`; `lerPreferencia(valor: string | null): PreferenciaTema` (valor inválido vira `'sistema'`); `resolverTema(preferencia, sistemaEscuro: boolean): 'claro' | 'escuro'`; `aplicarTema(raiz: HTMLElement, tema)` grava `data-tema` e `style.colorScheme`.
  - `script-tema.ts`: `SCRIPT_TEMA`, string de um IIFE com a mesma regra (lê `localStorage`, consulta `matchMedia('(prefers-color-scheme: dark)')`, aplica em `document.documentElement`; erro de `localStorage` bloqueado cai em `'sistema'`). O layout raiz põe `<script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA }} />` no `<head>` e `suppressHydrationWarning` no `<html>`, porque o atributo muda antes da hidratação (CASCA-49). O teste roda a string em jsdom.
  - `useTema(): { preferencia, escolher(p: PreferenciaTema) }` (cliente, `useSyncExternalStore` sobre o `localStorage`, `'sistema'` no servidor e na hidratação): `escolher` grava no `localStorage` e avisa quem lê. `SincronizadorTema`, montado uma vez em `app/provedores.tsx` para valer em toda página, aplica a escolha sem recarregar; com `'sistema'`, assina o evento `change` do `matchMedia` e desassina ao trocar (CASCA-48).
  - A dica (`primitivos/dica.tsx`) usa `bg-texto text-fundo`, o par invertido, que tem o mesmo contraste nos dois temas; `fundo-marca` com `texto-inverso` fica ilegível no escuro, onde `texto-inverso` é escuro.
  - Menu da conta: grupo "Tema" com `DropdownMenu.RadioGroup` ("Claro", "Escuro", "Sistema"), ligado a `useTema`.
  - Logo: duas imagens no mesmo link; a clara com `dark:hidden`, a escura (`/marca/kofi-concursos-horizontal_dark.png`) com `hidden dark:block` e `alt=""` para o leitor de tela não ler duas vezes (CASCA-50).
  - Teste de contraste (CASCA-47): lê o `tokens.css`, resolve os `var()` de cada tema e confere a lista de pares da seção "Tema escuro" de `front-design-system.md` §2 nos dois temas.
- **Dependencies**: nenhuma biblioteca nova (sem `next-themes`).

### PWA

- **Location**: `apps/web/app/manifest.ts`; `apps/web/app/icones/[tamanho]/route.tsx`; ícone-fonte `apps/web/app/icones/monograma.tsx`.
- **Interfaces**: `manifest(): MetadataRoute.Manifest` com os campos de CASCA-42 (cores lidas de constantes `COR_TEMA`/`COR_FUNDO` em `packages/ui/src/estilos/cores-pwa.ts`, que o teste compara com o `tokens.css`). A rota dos ícones responde `GET /icones/180`, `/icones/192`, `/icones/512` e `/icones/512-maskable` com `ImageResponse` de `next/og` (PNG), desenhando o monograma "K" provisório (Q5) como SVG de traços (sem depender de arquivo de fonte); `generateStaticParams` gera os 4 no build. `metadata` do layout raiz declara `manifest: '/manifest.webmanifest'` e `icons.apple: '/icones/180'` (CASCA-43); o teste dos ícones lê o tamanho de cada PNG (CASCA-44).

---

## Data Models

Nenhuma mudança no banco. Tipos novos (`ItemNavegacao`, `Mensagem`, `ChaveErroCliente`, `ErroApi`) estão nos componentes acima.

---

## Error Handling

- A ordem em `decidirAcessoPagina` é a do `rotaAluno`: sessão → `ativo` → papel. Erro do banco ao consultar a sessão não vira "seguir": a exceção sobe, o Next responde 500 e a página não é renderizada.
- O `apiCliente` nunca expõe `erro.mensagem` do servidor; só o código chega à interface, e o texto sai do catálogo.

---

## Must never

| # | Mechanism |
| --- | --- |
| N1 | `decidirAcessoPagina` em `proxy.ts`: `/admin` e abaixo só seguem com `papel === 'admin'` lido de `getSession`; o proxy roda também nas requisições RSC da navegação interna. Teste de integração com sessão real de aluno (CASCA-20) |
| N2 | Mesma função: sem sessão ou `ativo === false` redireciona antes de qualquer página; área do aluno é tudo que não é público nem `/admin` (negação por padrão). Os layouts aplicam `acessoDaArea` de novo, com `ativo` e papel (CASCA-18) |
| N3 | O menu só renderiza itens de `DISPONIVEIS`; um teste confere que cada chave disponível tem `page.tsx` na rota declarada (CASCA-08) |
| N4 | `ErroApi` não carrega a mensagem do servidor; `mensagemDoErro` só devolve entradas do catálogo; `app/page.tsx` só mostra `motivo` que seja chave do catálogo, nunca o valor recebido (CASCA-33, CASCA-45) |
| N5 | Teste que varre os textos de `MENSAGENS` e os rótulos de `ITENS_ALUNO`/`ITENS_ADMIN` procurando os termos proibidos, como palavras inteiras e sem diferenciar maiúsculas (CASCA-34) |
| N6 | Regra local do ESLint `kofi/sem-cor-solta` em `apps/web/**/*.tsx` e `packages/ui/**/*.tsx` (hexadecimal, `rgb(`/`hsl(` e valor arbitrário `-[...]` fora de variante `…]:`), mais `--color-*: initial` no `tokens.css`, que tira as cores padrão do Tailwind (CASCA-02, CASCA-03) |
| N7 | Teste de contraste sobre o `tokens.css` nos dois temas, com a lista de pares do design system; um token novo sem par que passe quebra o teste (CASCA-47) |

---

## Risks & Concerns

| Concern | Location (file:line) | Impact | Mitigation |
| --- | --- | --- | --- |
| O proxy consulta a sessão em toda requisição de página, inclusive nos prefetch de `Link` | `apps/web/proxy.ts` (novo) | Uma leitura por chave primária em `sessoes` por requisição; mais carga no banco | Aceito pelo dono na escolha da abordagem. Não pular prefetch no matcher: prefetch sem checagem entregaria a página a quem não pode. Medir na `000c` (k6) |
| O Next diz que o proxy não deve ser a única checagem | docs do Next 16.5.3, `proxy.md` | Uma página que leia dados sem checar depende só do proxy | Toda leitura de dados continua em `rotaAluno`/`rotaAdmin` ou serviço que confere a sessão (req-000a); os layouts conferem de novo |
| `lucide-react` 1.95.0 foi publicado há menos de 1 dia | npm, 2026-12-22 06:12 UTC | A política de supply-chain recusa | Fixar a versão anterior mais nova com mais de 1 dia |
| Suporte do Tailwind a `--text-*--letter-spacing` não confirmado na doc lida | `front-design-system.md` §8 | `text-display` sem o `-0.02em` | Conferir no código do `tailwindcss` instalado na S1; se não houver, usar `--text-display--letter-spacing` → `tracking-*` no componente via token `--tracking-titulo` |
| `@theme` com `var()` de fonte exige `@theme inline` | `front-design-system.md` §8 | Fonte não aplicada | O `tokens.css` separa as fontes em `@theme inline`; o doc §8 é corrigido no mesmo commit |
| `ImageResponse` (`next/og`) dentro do Vitest | `apps/web/app/icones/[tamanho]/route.tsx` | Teste dos ícones pode não rodar fora do Next | Se não rodar no Vitest, os PNG são gerados uma vez por script e versionados em `apps/web/public/icones/`, e o teste lê os arquivos |
| `packages/ui` com `moduleResolution: NodeNext` recusa `next/link` e `next/navigation` (o pacote `next` não tem `exports`) | `packages/ui/tsconfig.json` | `tsc -b` falha | Resolvido na S3: o `tsconfig` do `packages/ui` usa `module: ESNext` e `moduleResolution: Bundler`, porque só o bundler do Next e o Vitest leem o pacote |
| `next build` baixa as fontes do Google | `apps/web/app/layout.tsx` | Build sem rede falha | CI tem rede; registrar no `README` de desenvolvimento |

---

## Tech Decisions (only non-obvious ones)

| Decision | Choice | Rationale |
| --- | --- | --- |
| Testes de componente | Vitest + Testing Library (`@testing-library/react`, `@testing-library/user-event`) em `jsdom`, por arquivo (`// @vitest-environment jsdom`), no projeto `unidade` | Já previsto em `STATE.md` `## Testing`; acrescenta as bibliotecas em `bibliotecas.md` |
| Teste dos tokens | `compile` de `@tailwindcss/node` sobre o `tokens.css`, pedindo `bg-primaria` e `bg-blue-600` | Prova CASCA-01 e CASCA-02 sem subir o Next |
| `cn` sem `clsx` | `cx` do `cva` + `twMerge` | `bibliotecas.md` lista só `cva` + `tailwind-merge` |
| `packages/ui` depende de `next` (peer) | `next/link` e `next/navigation` dentro da casca | O app é só Next; uma camada de abstração de link não tem uso hoje |
| Rotas do Admin | `/admin/<pasta>` com as pastas do roteiro §4 | Uma fonte só para os nomes |

### Bibliotecas novas (atualizar `bibliotecas.md`; afeta o Dev A, colaboracao §3)

**Aprovação do Dev A** (bibliotecas novas e tokens de `front-design-system.md` §8, com as fontes em `@theme inline` e o `tokens.css` como fonte única): 2026-12-22 - user: "Aprovo (Recomendado)".

| Pacote | Onde | Já previsto em `bibliotecas.md`? |
| --- | --- | --- |
| `tailwindcss`, `@tailwindcss/postcss` | web | sim (Tailwind v4) |
| `@tailwindcss/node` | dev, teste dos tokens | não (mesmo projeto do Tailwind) |
| `radix-ui` | ui | sim (shadcn/Radix) |
| `class-variance-authority`, `tailwind-merge` | ui | sim |
| `lucide-react` | ui | sim |
| `sonner` | ui | sim |
| `@tanstack/react-query` | web | sim |
| `@testing-library/react`, `@testing-library/user-event`, `@testing-library/dom`, `jsdom` | dev | não (citados só no `## Testing` do `STATE.md`) |
