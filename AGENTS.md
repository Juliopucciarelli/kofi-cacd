# Kofi CACD — Instruções para agentes

Plataforma de preparação para o CACD (Instituto Rio Branco). Monorepo pnpm com Next.js 16, Prisma 7,
PostgreSQL, worker pg-boss, Asaas e Gemini. A especificação oficial é a PRD v2.1:
`docs/engenharia/PRD_Kofi_CACD_v2.1.md`.

## Como trabalhar neste repositório

Toda tarefa neste repositório usa duas skills, sempre juntas:
- `tlc-spec-driven`: o processo (Specify, Design, Tasks, Execute, Validate).
- `kofi-cacd`: as regras do projeto. Carregue-a junto com a tlc, em toda tarefa.

Em cada fase da tlc, siga a tabela "Passo 2" do `SKILL.md` da `kofi-cacd`.
Antes de desenhar ou escrever código, leia:
- sempre: `references/coding-principles.md` da tlc, `docs/engenharia/padroes-de-codigo.md` e `docs/engenharia/bibliotecas.md`
- backend (endpoint, serviço, regra, banco, job, Asaas, Gemini): `references/backend.md` da `kofi-cacd`
- telas e componentes: `references/frontend.md` e os arquivos `references/front-*.md` da `kofi-cacd`

Siga `docs/engenharia/fluxo-de-trabalho.md` (fontes de verdade, Git direto na `main` e checklist de entrega).

## Onde ficam as coisas

- Skills: `.agents/skills/` (cópia oficial). `.claude/skills/` é gerada por `node scripts/sync-skills.mjs`; não edite.
- Specs, decisões e verificações da tlc: `.specs/`.
- Documentação de engenharia: `docs/engenharia/`.

## Idioma

Responda e escreva documentação em português do Brasil. Identificadores de domínio em português, sem acento.
