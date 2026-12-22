# Bibliotecas Oficiais do Kofi CACD

Lista fechada. Não adicione outra biblioteca para a mesma finalidade.
Para incluir uma nova: justifique no PR, atualize este arquivo e avise o outro dev.

## Base (definida pela PRD)

| Finalidade | Biblioteca |
|---|---|
| Framework web | Next.js 16 (App Router) + React + TypeScript |
| Monorepo | pnpm workspaces |
| Banco | PostgreSQL + Prisma 7 |
| Filas e jobs | pg-boss (sem Redis) |
| Autenticação | Better Auth (Google OAuth para alunos, e-mail + senha Argon2 no Admin) |
| Validação | Zod |
| Logs e erros | pino + Sentry |
| E-mail | Resend (ou SES) |
| IA | SDK oficial do Gemini (`@google/genai`) — só no servidor |
| Relatório Word | `docx` |
| Testes | Vitest + Playwright |

## Frontend

| Finalidade | Biblioteca | Observação |
|---|---|---|
| Estilo | Tailwind CSS v4 | Tokens em `packages/ui/src/estilos/tokens.css` |
| Componentes base | shadcn/ui (Radix) | Instalados em `packages/ui/src/primitivos/` |
| Variantes de componente | `class-variance-authority` + `tailwind-merge` (`cn`) | |
| Ícones | `lucide-react` | Único pacote de ícones |
| Formulários | `react-hook-form` + `@hookform/resolvers/zod` | Schema vem de `packages/contracts` |
| Máscaras (CPF, CEP, telefone, moeda) | `react-number-format` | |
| Datas | `date-fns` v4 + `@date-fns/tz` (locale `ptBR`) | Sem moment, dayjs ou luxon |
| Calendário | `react-day-picker` v9 (via shadcn `Calendar`) | Usado só dentro dos componentes `Campo*Data*` |
| Toasts | `sonner` (via shadcn) | Usado só pelo hook `useFeedback` |
| Dados no cliente (polling, mutações) | `@tanstack/react-query` | |
| Estado na URL (busca, filtros, paginação) | `nuqs` | |
| Tabelas | `@tanstack/react-table` | Usado só pelo componente `TabelaDados` |
| Listas longas | `@tanstack/react-virtual` | |
| **Árvores** | `@headless-tree/core` + `@headless-tree/react` | Usado só pelo componente `ArvoreAssuntos` |
| Arrastar e soltar (fora de árvores) | `@dnd-kit/core` | |
| **Gráficos** | `recharts` (via shadcn `Chart`) | Usado só pelos componentes `Grafico*` |
| Markdown do Livro Vivo | `react-markdown` + `remark-gfm` + `rehype-sanitize` | |

## Backend e worker

| Finalidade | Biblioteca |
|---|---|
| Driver do Postgres para o Prisma 7 | `pg` + `@prisma/adapter-pg` (o Prisma 7 exige driver adapter) |
| Hash de senha do Admin (Argon2id) | `@node-rs/argon2` (usado só por `apps/web/servidor/auth/senha.ts`) |
| Sentry | `@sentry/nextjs` no web e `@sentry/node` no worker |
| Datas e fuso | `date-fns` v4 + `@date-fns/tz` |
| Criptografia AES-256-GCM | `node:crypto` (nativo) |
| CSV | `papaparse` |
| Testes de carga | k6 |

## Qualidade (CI)

| Finalidade | Ferramenta |
|---|---|
| Lint | ESLint (config do Next + `typescript-eslint` strict) |
| Cobertura | `@vitest/coverage-v8` |
| Formatação | Prettier |
| Código duplicado | `jscpd` |
| Exports e arquivos sem uso | `knip` |
| Teste dos tokens do Tailwind | `@tailwindcss/node` (`compile` sobre o `tokens.css`) |
| Testes de componente | `@testing-library/react` + `@testing-library/user-event` + `@testing-library/dom`, em `jsdom` por arquivo |
