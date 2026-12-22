# STATE

## Testing

> De `.claude/skills/kofi-cacd/references/processo-tlc.md` §6, `docs/engenharia/padroes-de-codigo.md` §10 e NFR-012. Os comandos nascem na `req-000a-fundacao` (S1 e S2); confirmados pelo dono com a aprovação das tasks dessa feature.

| Code layer | Test type | Depth | Location | Command |
| --- | --- | --- | --- | --- |
| `packages/core` | unitário | todos os ramos, 1:1 com os critérios, cobertura de linhas ≥ 80% | `*.test.ts` ao lado do código | `pnpm exec vitest run --project unidade --reporter=verbose <arquivos>` |
| `packages/contracts`, `packages/integracoes`, regras de `apps/worker` sem banco | unitário | ramos dos critérios | `*.test.ts` ao lado | idem |
| `packages/db/src/consultas`, `apps/web/servidor`, jobs, migrations e seed | integração com `kofi_test` | caminho feliz, borda e erro | `*.integration.test.ts` ao lado | `pnpm exec vitest run --project integracao --reporter=verbose <arquivos>` |
| Route handlers (`app/api/**/route.ts`) | integração, chamando o handler exportado com `Request` | status, contrato Zod, papel e acesso por plano | `route.integration.test.ts` | idem |
| Componentes com lógica | Vitest + Testing Library | estados e interações | `*.test.tsx` | `pnpm exec vitest run --project unidade --reporter=verbose <arquivos>` |
| Fluxos críticos | Playwright e2e | login, questão, simulado, checkout Pix, bloqueio Free | `apps/web/e2e/` | a partir da `req-000c` |
| Configuração de ferramentas (lint, CI, cobertura) | teste que roda a ferramenta sobre um arquivo de exemplo em `ferramentas/exemplos/` | o caso que deve falhar e o que deve passar | `ferramentas/*.test.ts` | projeto `unidade` |

`pnpm test` roda os projetos `unidade` e `integracao`; é o comando da CI. Os testes de integração rodam em série (`fileParallelism: false`) porque compartilham `kofi_test`.

## Decisions

### AD-001
- **Decision**: Todo `id` UUID é gerado pela aplicação em versão 7 (`@default(uuid(7))` no Prisma, `gerarId()` de `@kofi/core` em SQL e seeds); nenhuma coluna `id` tem DEFAULT no banco.
- **Reason**: O roteiro (item 25) aprovou v7 pela aplicação, e o dono pediu tirar o DEFAULT v4 (req-000a, Q2) para nenhum insert gerar v4 sem perceber.
- **Trade-off**: `INSERT` por SQL sem `id` falha; importadores e scripts precisam chamar `gerarId()`.
- **Status**: active

### AD-002
- **Decision**: Aluno e admin são contas separadas: o Better Auth roda com o vínculo de contas desligado (`accountLinking.enabled: false`, implícito e por `/link-social`), `rotaAluno` recusa admin e `rotaAdmin` recusa aluno.
- **Reason**: O dono escolheu recusar login Google com e-mail de conta existente (req-000a, Q3), para um login Google nunca entrar numa conta admin.
- **Trade-off**: Quem é admin e quer estudar precisa de outro e-mail.
- **Status**: active

### AD-003
- **Decision**: Os pacotes do monorepo compilam com `tsc -b` (project references) para `dist/`, consumidos por web, worker e testes.
- **Reason**: Escolha do dono (req-000a, Design). Caminho previsível, sem biblioteca nova e sem depender do type stripping do Node com o client gerado do Prisma 7.
- **Trade-off**: Um passo de build (ou `tsc -b --watch`) antes de rodar o worker.
- **Status**: active

### AD-004
- **Decision**: Todo rate-limit (login do Better Auth e rotas `/api/v1`) usa um único contador atômico no Postgres (`limites_requisicao`, função `consumirLimite`), com limites em `configuracoes`.
- **Reason**: Sem Redis (PRD) e com mais de uma instância possível no Railway; o dono aprovou a tabela (req-000a, Q2).
- **Trade-off**: Uma escrita no banco por requisição limitada; limpeza diária pelo job `limites.limpar`.
- **Status**: active

### AD-005
- **Decision**: O design system do Kofi usa a paleta Petróleo, Esmeralda e Areia e as fontes Source Sans 3 (interface e Livro Vivo) e Source Serif 4 (títulos principais), com tokens em português no `@theme` do Tailwind v4, conforme `.agents/skills/kofi-cacd/references/front-design-system.md`. Substitui o teal `#14796f`, navy `#123a46`, gold `#c89b3c` e a Inter que a PRD v2.1 citava.
- **Reason**: Premissas de design do dono (2026-12-22), que chamou a troca de "decisão definitiva". Tons abaixo do WCAG AA foram escurecidos com a aprovação dele.
- **Trade-off**: O protótipo `04_Prototipo_Interativo_Kofi_CACD_ABRA_AQUI.html` segue com as cores antigas e não serve mais de referência de cor; vale para fluxo e conteúdo.
- **Status**: active
