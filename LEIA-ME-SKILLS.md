# Skill do Kofi CACD + tlc-spec-driven — como instalar

## O que tem neste pacote

```
.agents/skills/kofi-cacd/                 ← skill do projeto (cópia oficial)
  SKILL.md                                orquestrador: liga cada fase da tlc às regras do Kofi
  references/processo-tlc.md              como aplicar a tlc no Kofi (tamanhos, IDs, Must never, testes, Git)
  references/backend.md                   camadas, sem duplicação, endpoints, banco, Asaas, Gemini
  references/frontend.md                  regras gerais de tela
  references/front-design-system.md       cores, tipografia, espaçamento, responsividade
  references/front-componentes-e-layout.md componentização, posicionamento, cartão/lista/tabela, modais, divisores
  references/front-formularios-e-buscas.md formulários, data e hora, busca, filtros, listas
  references/front-feedback.md            padrão único de mensagens
  references/front-graficos-e-arvores.md  recharts e headless-tree
docs/engenharia/
  PRD_Kofi_CACD_v2.1.md                   PRD em Markdown
  padroes-de-codigo.md                    padrões e boas práticas
  bibliotecas.md                          lista fechada de bibliotecas
  dominio-kofi.md                         resumo das regras de negócio
  colaboracao.md                          como vocês dois trabalham juntos
scripts/sync-skills.mjs                   copia .agents/skills → .claude/skills
```

## Passo a passo (uma vez, por um de vocês)

1. **Copie este pacote para a raiz do repositório.**

2. **Coloque a `tlc-spec-driven` dentro do repositório**, para os dois usarem a mesma versão:
   ```bash
   git clone --depth 1 https://github.com/tech-leads-club/agent-skills /tmp/agent-skills
   cp -r "/tmp/agent-skills/packages/skills-catalog/skills/(development)/tlc-spec-driven" .agents/skills/
   ```
   Confira no `SKILL.md` dela a versão (`version: 5.1.0` quando a `kofi-cacd` foi escrita).
   Leia a skill antes de commitar: ela é de terceiros e roda scripts Python na máquina de vocês.

3. **Copie as skills para a pasta do Claude Code:**
   ```bash
   node scripts/sync-skills.mjs
   ```

4. **Aponte as duas ferramentas para as skills.** No `AGENTS.md` (Antigravity) e no `CLAUDE.md`
   (Claude Code), acrescente:
   > Para qualquer tarefa neste repositório, use as skills `tlc-spec-driven` (processo) e `kofi-cacd`
   > (regras do projeto). Siga `docs/engenharia/colaboracao.md`.

   Não substitua o `AGENTS.md` existente: a PRD cita esse arquivo como fonte da estrutura curricular.

5. **Preencha a tabela "Divisão de trabalho"** em `docs/engenharia/colaboracao.md`.

6. **Commit:** `chore: adiciona skills kofi-cacd e tlc-spec-driven`.

## Requisitos da tlc em cada máquina

- **Python 3.8+** (os gates da tlc são scripts Python). No Windows, o comando é `python` ou `py -3`.
- **Git**, e no Windows o **bash do Git for Windows** (a tlc roda as provas em bash).
- Opcional: o hook de commit da tlc, que valida cada mensagem de commit (instruções no topo de
  `.agents/skills/tlc-spec-driven/scripts/check_commit.py`).

## Uso no dia a dia

- Peça a tarefa normalmente ("vamos especificar o REQ-006") ou chame `/tlc-spec-driven`. A `kofi-cacd`
  entra junto e acrescenta as regras do projeto em cada fase.
- A tlc vai parar duas vezes para a sua aprovação: na spec e nas tasks. Responda com suas palavras;
  ela registra a aprovação no arquivo.
- Editou a `kofi-cacd`? Edite em `.agents/skills/kofi-cacd/`, rode `node scripts/sync-skills.mjs` e
  commite as duas pastas.
