# req-000a-fundacao Tasks

**Approved**: 2026-12-21 - user: "bora"
**Slice gate**: `pnpm exec vitest run --reporter=verbose <arquivos de teste da slice>`
**Run unidade**: `pnpm exec vitest run --project unidade --reporter=verbose`
**Run integracao**: `pnpm exec vitest run --project integracao --reporter=verbose`
**Run build**: `pnpm build && echo "BASE-01 pnpm build terminou com código 0"`
**Run duplicacao**: `pnpm jscpd && pnpm knip && echo "BASE-07 jscpd e knip sem itens na linha de base"`
**Build**: `pnpm build; pnpm typecheck; pnpm lint; pnpm test; pnpm jscpd; pnpm knip`

Antes da S1, fora de slice e com a autorização do dono: `git init -b main`, remoção de `front/` e `back/`
(roteiro, pergunta 2; `front/` só tem um README já enviado ao `kofi-front`), primeiro commit
`chore: importa docs e skills` na `main` e branch `feat/req-000a-fundacao`.

## Slices

- [x] **S1** Esqueleto ponta a ponta: monorepo, linha de base, `kofi_test`, `/api/saude` e página raiz - BASE-01, BASE-08, BASE-11, BASE-51..54
  Where: raiz (`package.json`, `pnpm-workspace.yaml`, `tsconfig*.json`, `vitest.workspace.ts`, `.gitignore`), `packages/db` (`prisma.config.ts`, `schema.prisma` via `db pull`, `migrations/0_init`, `src/cliente.ts`, `src/consultas/saude.ts`, `teste/preparar-base.ts`, `teste/limpar.ts`), `apps/web` (`app/layout.tsx`, `app/page.tsx`, `app/api/saude/route.ts`), pacotes vazios `core`, `contracts`, `ui`, `integracoes` e `apps/worker` compilando. Atualiza `bibliotecas.md` com as bibliotecas aprovadas.
- [x] **S2** Qualidade: camadas, supressões, `any`, cobertura, duplicação e CI - BASE-02..07
  Where: `eslint.config.mjs`, `ferramentas/checar-supressoes.mjs`, `ferramentas/exemplos/`, `ferramentas/*.test.ts`, `knip.json`, `.jscpd.json`, `.github/workflows/ci.yml`. BASE-06 é provado por um teste que lê o `ci.yml`; a CI verde no GitHub só aparece depois do push, que pede o seu ok.
- [x] **S3** Ambiente, logger e Sentry - BASE-09, BASE-10, BASE-41, BASE-42, BASE-44
  Where: `packages/contracts/src/ambiente.ts`, `.env.example`, `packages/integracoes/src/observabilidade/`, `apps/web/instrumentation.ts`, `apps/web/sentry.*.config.ts`.
- [x] **S4** Ajustes de schema, ids v7 e cifra - BASE-12..17, BASE-21
  Where: `migrations/1_ajustes_fundacao`, `schema.prisma` (`@default(uuid(7))`), `packages/core/src/ids/`, `packages/core/src/cripto/`, `packages/db/src/consultas/usuarios.ts`.
- [x] **S5** Configurações e seed - BASE-19, BASE-20, BASE-22, BASE-23
  Where: `packages/contracts/src/configuracoes.ts`, `packages/db/src/consultas/configuracoes.ts`, `packages/db/seed/`.
- [x] **S6** Better Auth - BASE-18, BASE-24..29
  Where: `apps/web/servidor/auth/`, `apps/web/app/api/auth/[...all]/route.ts`, `apps/web/teste/fabricas.ts`. BASE-26 simula o retorno do Google com `fetch` interceptado no teste, sem rede.
- [x] **S7** Wrappers de rota, erros e log por requisição - BASE-31..38, BASE-40, BASE-43
  Where: `packages/core/src/erros.ts`, `packages/contracts/src/erros.ts`, `apps/web/servidor/rotas/`, rotas de teste em `apps/web/teste/`.
- [x] **S8** Rate-limit no Postgres - BASE-30, BASE-39
  Where: `packages/db/src/consultas/limites.ts`, `servidor/auth/auth.ts` (`customStorage`, `customRules`), resposta 429 em `[...all]/route.ts`, `servidor/rotas/rota.ts`.
- [x] **S9** Eventos de produto e worker - BASE-45..50
  Where: `packages/contracts/src/eventos.ts`, `apps/web/servidor/eventos/`, `packages/db/src/consultas/eventos.ts`, `apps/worker/src/`, `apps/worker/jobs/limites.limpar.ts`.

## Handoff

**Settled mid-build:** 2026-12-21, pnpm desta máquina quebrado (lançador do nvm sem pnpm instalado): "Instalar pnpm global (Recomendado)" - instalado `pnpm@11.29.1` com `npm i -g`; o projeto fixa `packageManager: pnpm@11.29.1` porque o corepack 0.33 não roda o pnpm 12.
**Settled mid-build:** 2026-12-21, S2: ESLint 10.17.0, como no design. O `eslint-config-next` 16.5.3 aceita `eslint >=9`, mas os plugins que ele traz (`eslint-plugin-react`, `-import`, `-jsx-a11y`) declaram peer só até o 9; rodam no 10 (as regras de React, Next e jsx-a11y disparam no lint) e o `pnpm peers check` avisa. O ESLint 9 foi descartado por estar fora de suporte. Versões publicadas há menos de 1 dia não entram: nada em `minimumReleaseAgeExclude`; `typescript-eslint` 8.76.0 e `globals` 17.15.0.
**Settled mid-build:** 2026-12-21, S3: o web liga o Sentry em `apps/web/servidor/observabilidade.ts`, chamado pelo `register` do `instrumentation.ts` nos dois runtimes (o `@sentry/nextjs` escolhe o SDK de cada um), no lugar de `sentry.server.config.ts` e `sentry.edge.config.ts`, que seriam cópias. Sem `withSentryConfig` no `next.config.ts`: ele só serve para source maps e Sentry no navegador, fora da `000a`. `@sentry/nextjs` e `@sentry/node` 11.28.0, porque o 11.29.0 saiu há menos de 1 dia. `dataCollection` também desliga `genAI`. O pino não passa os vínculos de `logger.child` pelo formatador, então `criarLogger` envolve `child` para redigi-los.
**Settled mid-build:** 2026-12-21, S5: o seed fica em `packages/db/src/seed/` (`dados.ts`, `semear.ts`, `executar.ts`) e não em `packages/db/seed/`, porque o client gerado do Prisma 7 só roda compilado (AD-003). `pnpm db:seed` gera o client, roda `tsc -b` e executa `dist/seed/executar.js`; sem `DATABASE_URL` ele recusa. O pnpm desta máquina às vezes falha com `CommandNotFound` quando vários `pnpm` rodam ao mesmo tempo; rodar de novo, ou chamar `node_modules/.bin`, resolve.
**Settled mid-build:** 2026-12-22, S9: o job fica em `apps/worker/src/jobs/limites-limpar.ts` (dentro de `src/`, que o `tsc -b` compila, AD-003). Achado no teste de BASE-47: o `@prisma/adapter-pg` envia `Date` sem fuso, e a sessão do Postgres local está em `America/Sao_Paulo`, então tudo que o Prisma gravava ou comparava ficava 3 h deslocado (a limpeza apagaria contadores vigentes). `obterPrisma` agora abre a sessão com `TimeZone=UTC`, coberto por um teste BASE-47.
**Dispatched:** 2026-12-22, Verifier (independent sub-agent) over HEAD after this line is committed; no screens sub-agent (no criterion cites a capture)
**Walked:** none
