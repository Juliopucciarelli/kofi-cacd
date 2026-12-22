---
name: kofi-cacd
description: Regras do projeto Kofi CACD para qualquer trabalho no repositório (features, correções, telas, componentes, endpoints, banco, jobs, Asaas, Gemini). Orquestra a skill pública tlc-spec-driven, que conduz o processo (Specify, Design, Tasks, Execute, Validate), e injeta em cada fase a PRD, os padrões de código, o design system e as regras de colaboração entre os dois desenvolvedores. Use junto com /tlc-spec-driven sempre que for especificar, projetar, implementar ou validar algo no Kofi CACD.
---

# Kofi CACD — Skill do Projeto (orquestra a tlc-spec-driven)

## Divisão de papéis

| Quem | Responde por | Exemplos |
|---|---|---|
| **`tlc-spec-driven`** | **o processo** | fases, auto-sizing, perguntas e aprovações, EARS, slices, gates em Python, commits por slice, Verifier independente, `.specs/` |
| **`kofi-cacd` (esta skill)** | **as regras do projeto** | PRD, IDs de requisito, o que nunca pode acontecer, camadas, padrões de código, design system, bibliotecas, colaboração |
| **PRD** (`docs/engenharia/PRD_Kofi_CACD_v2.1.md`) | **o produto** | o que o sistema faz |

Em caso de conflito:
- Sobre **como trabalhar** (fases, aprovações, gates, commits, testes, verificação): vale a `tlc-spec-driven`.
  Esta skill **nunca** dispensa, enfraquece ou pula um gate, uma aprovação ou o Verifier da tlc.
- Sobre **o que construir e com quais convenções**: vale esta skill, e acima dela a PRD.
- Se a PRD e o pedido do dev divergem: é uma decisão do dev, perguntada na fase Specify, registrada
  como `AD-NNN` e em `## Differences from the source` (ver `references/processo-tlc.md`).

## Passo 0 — Garantir as duas skills

1. Confirme que a `tlc-spec-driven` está disponível (Claude Code: `.claude/skills/` ou `~/.claude/skills/`;
   Antigravity: `.agents/skills/` ou a pasta global). Esta skill foi escrita para a **v5.1.0**.
2. Se não estiver: **pare** e peça ao dev para instalá-la (`LEIA-ME-SKILLS.md`). Para tarefas Small
   (≤ 3 arquivos, uma frase), pode seguir aplicando o contrato da tlc manualmente e avisando que os
   scripts não rodaram.
3. Carregue a `tlc-spec-driven` e leia o `SKILL.md` dela **inteiro** antes de agir. Os scripts dela
   rodam a partir da pasta dela (`python3 <pasta-da-tlc>/scripts/...`; no Windows, `python` ou `py -3`).

## Passo 1 — Situar a tarefa no projeto

1. Identifique o(s) **REQ** da PRD que a tarefa atende (e as RN e NFR ligadas). Sem REQ correspondente,
   pergunte ao dev se é algo novo antes de especificar.
2. Confira em `docs/engenharia/colaboracao.md` quem é o **dono da feature**. Se for o outro dev, pare e avise.
3. Leia `docs/engenharia/dominio-kofi.md`.
4. Crie a branch (`feat/req-006-resolucao-questoes`) e a pasta da feature em `.specs/features/`
   com o mesmo nome (convenções em `references/processo-tlc.md`).

## Passo 2 — Rodar a tlc, injetando o Kofi em cada fase

| Fase da tlc | O que esta skill acrescenta | Leia |
|---|---|---|
| **Auto-sizing** | Pagamento, acesso/planos, IA, simulado, antipirataria, LGPD, dados fiscais e importação em massa **nunca** são Small nem Medium: são no mínimo **Large**, com Discuss. | `references/processo-tlc.md` §1 |
| **Specify** | Pasta e IDs no padrão Kofi; PRD e protótipo como fontes; lista-base de "Must never" do Kofi; textos literais da PRD copiados como estão; regras de acesso por plano viram critérios. | `references/processo-tlc.md` §2–§5 |
| **Discuss** | Perguntar só o que a PRD não decide. O que a PRD decide é fato, não pergunta. | `references/processo-tlc.md` §3 |
| **Design** | Camadas e lugar único de cada função; contrato Zod primeiro; busca obrigatória por funções e componentes que já existem; mecanismo Kofi para cada "Must never"; componentes do catálogo. | `references/backend.md`, `references/frontend.md`, `docs/engenharia/padroes-de-codigo.md` |
| **Tasks** | `## Testing` do Kofi em `.specs/STATE.md`; comandos de teste que imprimem o nome de cada teste; slices verticais. | `references/processo-tlc.md` §6 |
| **Execute** | Padrões de código, bibliotecas, design system e regras de front e back, slice a slice. | ver tabela abaixo |
| **Validate** | Verifier independente; sem sub-agentes, o agente do **outro dev** faz a verificação em sessão nova. | `references/processo-tlc.md` §7 |
| **Depois do gate** | PR para a `main` com o checklist de `colaboracao.md`. | `docs/engenharia/colaboracao.md` |

**Durante Design e Execute, carregue só o que a slice precisa:**

| A slice mexe em | Leia |
|---|---|
| Qualquer código | `docs/engenharia/padroes-de-codigo.md`, `docs/engenharia/bibliotecas.md` |
| Endpoint, serviço, regra, banco, job, Asaas, Gemini | `references/backend.md` |
| Tela, componente, layout | `references/frontend.md` + `references/front-componentes-e-layout.md` + `references/front-design-system.md` |
| Formulário, data/hora, busca, filtro, lista | `references/front-formularios-e-buscas.md` |
| Mensagens, confirmação, estados vazio/erro | `references/front-feedback.md` |
| Gráfico ou árvore | `references/front-graficos-e-arvores.md` |

## Prioridade entre a tlc e o Kofi ao escrever código

Leia `references/coding-principles.md` **da tlc** antes de cada implementação, como ela pede. Depois, aplique o Kofi:

| Assunto | Quem decide |
|---|---|
| **Quanto mudar:** escopo, simplicidade, nada além do pedido, código vizinho, código morto antigo, integridade dos testes | **tlc** (`coding-principles.md`) |
| **Como o código novo é escrito e onde ele fica:** nomes, camadas, componentes, bibliotecas, design system, formato de erro | **kofi-cacd** (as convenções do projeto, que a tlc manda seguir) |

Consequências práticas:
- Os padrões do Kofi valem para o código **criado ou alterado pela slice**. Código antigo fora do padrão
  é apontado no relatório da slice, não corrigido, a menos que o dev peça.
- Componentes do catálogo e funções das camadas são criados **quando a spec atual precisa deles**,
  nunca antecipados.
- Reutilizar ou estender uma função existente vale só para uma necessidade da spec atual. Nada de
  parâmetro "para o futuro".

## O que já vem da tlc (esta skill não repete)

A `tlc-spec-driven` já garante, e a `kofi-cacd` não reescreve: consultar fatos e perguntar decisões;
escrever cada fato uma vez; rodar regras onde os testes alcançam; nunca enfraquecer testes; commits
por slice; aprovação vale só para trabalho local; voz dos artefatos. Onde o Kofi acrescenta algo a esses
pontos, ele só diz **onde** e **com quê** no projeto. Por exemplo: "onde os testes alcançam" é
`packages/core`, `packages/db/src/consultas` ou `apps/web/servidor`.

## Regras do Kofi que valem em todas as fases

1. **A PRD decide o produto.** O que ela define é fato. Desvio é pergunta ao dev (ver `processo-tlc.md` §3).
2. **Acesso, cotas, preços, notas, tempo do simulado, filtro, busca, ordenação e contagem** rodam no servidor.
3. **Procure antes de criar** função, componente, hook, schema ou query, na camada certa
   (`docs/engenharia/padroes-de-codigo.md` §8).
4. **Títulos dos artefatos da tlc em inglês, texto em português.** Identificadores nunca são traduzidos.
5. **Nada de Onda 2** (vídeo, grupos, Corpo/Foco) nem das regras revogadas da spec v1.
