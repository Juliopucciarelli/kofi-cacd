# Colaboração entre os dois desenvolvedores (Claude Code + Antigravity)

Este projeto é desenvolvido por duas pessoas, cada uma com seu próprio agente:

- **Dev A:** Claude Code (lê `.claude/skills/` e `CLAUDE.md`)
- **Dev B:** Google Antigravity / Gemini (lê `.agents/skills/` e `AGENTS.md`)

Os dois agentes usam as mesmas duas skills:
- **`tlc-spec-driven`** (pública, Tech Leads Club): o processo. Specify → Design → Tasks → Execute → Validate.
- **`kofi-cacd`** (deste repositório): as regras do projeto, aplicadas em cada fase da tlc.

## 1. Fontes de verdade (nesta ordem)

1. `docs/engenharia/PRD_Kofi_CACD_v2.1.md` (PRD oficial)
2. `.specs/features/<feature>/spec.md` aprovada (o que a feature faz, com os desvios da PRD aprovados)
3. `packages/contracts` (schemas Zod: o contrato entre telas e servidor)
4. `docs/engenharia/` (domínio, padrões de código, bibliotecas, este arquivo)
5. `.specs/STATE.md` (decisões de projeto `AD-NNN`)

Se o agente encontrar um conflito entre o código e a PRD, ele **para e pergunta**. Não escolhe sozinho.

## 2. Divisão de trabalho: por feature, de ponta a ponta

A `tlc-spec-driven` constrói em **slices verticais** (cada slice atravessa banco, servidor e tela).
Por isso, o trabalho é dividido **por feature**, não por camada: o dono de uma feature faz o front e o
back dela.

| Feature (`.specs/features/...`) | REQ | Dono | Fase atual |
|---|---|---|---|
| `req-000a-fundacao` | — | Dev A | Validate concluído, PR aberto (M0) |
| `req-000b-casca-e-design-system` | — | Dev B | Não iniciada (M0) |
| `req-029-controle-acesso` | REQ-029 | Dev A | Não iniciada (M1) |
| `req-015-auth-admin` | REQ-015 | Dev A | Não iniciada (M1) |
| `req-001-login-google-lgpd` | REQ-001 | Dev A | Não iniciada (M1) |
| `req-028a-landing-legal-faq` | REQ-028 (parte P0) | Dev B | Não iniciada (M1) |
| `req-017a-arvore-carga-edital` | REQ-017 (carga) | Dev B | Não iniciada (M1) |
| `req-018a-importacao-questoes` | REQ-018 (importação) | Dev B | Não iniciada (M1) |
| `req-019a-importacao-apostilas` | REQ-019 (apostilas) | Dev B | Não iniciada (M1) |
| `req-023a-planos-e-precos` | REQ-023 (preços) | Dev A | Não iniciada (M2) |
| `req-011a-modal-destravamento` | REQ-011 (modal) | Dev A | Não iniciada (M2) |
| `req-011b-checkout-pix-ativacao` | REQ-011 (Pix) | Dev A | Não iniciada (M2) |
| `req-012a-minha-assinatura` | REQ-012 (tela) | Dev A | Não iniciada (M2) |
| `req-005-base-conhecimento` | REQ-005 | Dev B | Não iniciada (M2) |
| `req-006-resolucao-questoes` | REQ-006 | Dev B | Não iniciada (M2) |
| `req-007a-raiox-edital` | REQ-007 (Raio-X e bibliografias) | Dev B | Não iniciada (M2) |
| `req-007b-livro-vivo` | REQ-007 (leitor) | Dev B | Não iniciada (M2) |
| `req-004a-cronograma-assistente` | REQ-004 (assistente e motor) | Dev A | Não iniciada (M3) |
| `req-020a-simulados-montagem` | REQ-020 (montagem) | Dev A | Não iniciada (M3) |
| `req-009-simulado-dois-turnos` | REQ-009 | Dev A | Não iniciada (M3) |
| `req-010a-pos-simulado-resultado` | REQ-010 (resultado) | Dev A | Não iniciada (M3) |
| `req-019b-importacao-flashcards-discursivas` | REQ-019 (flashcards e discursivas) | Dev B | Não iniciada (M3) |
| `req-033-flashcards-fsrs` | REQ-033 | Dev B | Não iniciada (M3) |
| `req-032b-caderno-erros` | REQ-032 (Caderno de Erros) | Dev B | Não iniciada (M3) |
| `req-008-treino-livre` | REQ-008 | Dev B | Não iniciada (M3) |
| `req-035a-idiomas-motor-ia` | REQ-035 (motor) | Dev A | Não iniciada (M4) |
| `req-011c-checkout-cartao-parcelado` | REQ-011 (cartão) | Dev A | Não iniciada (M4) |
| `req-012b-arrependimento-estorno` | REQ-012 (7 dias) | Dev A | Não iniciada (M4) |
| `req-010b-pos-simulado-benchmark` | REQ-010 (benchmark) | Dev A | Não iniciada (M4) |
| `req-010c-erros-simulado-caderno` | REQ-010 (conversão) | Dev A | Não iniciada (M4) |
| `req-036b-discursivas-correcao-ia` | REQ-036 (correção) | Dev A | Não iniciada (M4) |
| `req-036a-discursivas-acervo-redacao` | REQ-036 (acervo) | Dev B | Não iniciada (M4) |
| `req-004b-cronograma-agenda-recalculo` | REQ-004 (agenda) | Dev B | Não iniciada (M4) |
| `req-035b-idiomas-frentes-e-relatorio` | REQ-035 (frentes) | Dev B | Não iniciada (M4) |
| `req-032a-meu-caderno` | REQ-032 (Meu Caderno) | Dev B | Não iniciada (M4) |
| `req-023b-vouchers` | REQ-023 e 11 (vouchers) | Dev A | Não iniciada (M5) |
| `req-030-upgrade-proporcional` | REQ-030 | Dev A | Não iniciada (M5) |
| `req-012c-vigencia-avisos-conciliacao` | REQ-012 (vigência) | Dev A | Não iniciada (M5) |
| `req-011d-nfse` | REQ-011 (NFS-e) | Dev A | Não iniciada (M5) |
| `req-003a-tela-inicial-descoberta` | REQ-003 (Estado 1) | Dev B | Não iniciada (M5) |
| `req-003b-tela-inicial-rotina` | REQ-003 (Estado 2) | Dev B | Não iniciada (M5) |
| `req-002-boas-vindas` | REQ-002 | Dev B | Não iniciada (M5) |
| `req-021-alertas-admin` | REQ-021 | Dev B | Não iniciada (M5) |
| `req-014-alertas-aluno` | REQ-014 | Dev B | Não iniciada (M5) |
| `req-019c-gestao-atualidades` | REQ-019 e 34 (Admin) | Dev B | Não iniciada (M5) |
| `req-034-atualidades` | REQ-034 (aluno) | Dev B | Não iniciada (M5) |
| `req-022c-estorno-excepcional` | REQ-022 (estorno) | Dev A | Não iniciada (M6) |
| `req-000c-prontidao-lancamento` | — | Dev A | Não iniciada (M6) |
| `req-022a-alunos-e-cortesias` | REQ-022 (alunos) | Dev B | Não iniciada (M6) |
| `req-022b-pedidos-lgpd` | REQ-022 (LGPD) | Dev B | Não iniciada (M6) |
| `req-020b-simulados-metricas` | REQ-020 (métricas) | Dev B | Não iniciada (M6) |
| `req-018b-gestao-e-retificacao-questoes` | REQ-018 (gestão) | Dev B | Não iniciada (M6) |
| `req-026-configuracoes-gerais` | REQ-026 | Dev B | Não iniciada (M6) |
| `req-016-multi-concurso` | REQ-016 | Dev B | Não iniciada (M6) |
| `req-027-bancas-e-editais` | REQ-027 | Dev B | Não iniciada (M6) |
| `req-031-feriados` | REQ-031 | Dev B | Não iniciada (M6) |
| `req-017b-arvore-edicao-admin` | REQ-017 (edição) | Dev B | Não iniciada (M6) |
| `req-024-nps-admin` | REQ-024 | Dev A | Não iniciada (M7) |
| `req-025a-metricas-produto` | REQ-025 (produto e receita) | Dev A | Não iniciada (M7) |
| `req-025b-metricas-custo-ia` | REQ-025 (IA) | Dev A | Não iniciada (M7) |
| `req-013-nps-aluno` | REQ-013 | Dev B | Não iniciada (M7) |
| `req-028b-central-ajuda` | REQ-028 (P1) | Dev B | Não iniciada (M7) |

- Uma feature tem **um único dono**. Só ele edita a pasta dela em `.specs/` e aprova a spec e as tasks.
- Quem não é dono abre uma issue ou fala com o outro antes de mexer no código dela.
- Para começar uma feature: atualize a "Fase atual" dela nesta tabela num commit próprio, antes do Specify.
  Feature nova, fora da lista: adicione a linha do mesmo jeito.
- Ordem, dependências e tamanhos: `docs/engenharia/roteiro-onda-1.md`.

## 3. Quando uma feature afeta a do outro

Algumas mudanças atingem as duas pessoas. Nestes casos, o outro dev **aprova a seção correspondente
do `design.md`** antes das Tasks, e o aceite fica escrito lá (`**Aprovado por Dev B**: <data> - "<palavras>"`):

- Contrato existente em `packages/contracts` (mudar ou remover campo)
- `schema.prisma` e migrations
- `podeAcessar`, `erros.ts`, tokens do design system, catálogo de mensagens
- Nova biblioteca em `bibliotecas.md`

Contrato novo, usado só pela própria feature, não precisa dessa aprovação.

## 4. Pontos de conflito no Git

Estes arquivos geram conflito com facilidade. Puxe a `main` antes de mexer e faça commit logo:

- `packages/db/prisma/schema.prisma` e `packages/db/prisma/migrations/` (uma migration por vez; nunca
  edite migration que já está na `main`)
- `packages/contracts/**`, `packages/core/src/acesso/podeAcessar.ts`, `packages/core/src/erros.ts`
- `packages/ui/src/estilos/tokens.css`, `packages/ui/src/mensagens/catalogo.ts`
- `.specs/STATE.md` (número do próximo `AD-NNN`; ver `processo-tlc.md` §8 na skill)
- `pnpm-lock.yaml` e `docs/engenharia/bibliotecas.md`

## 5. Git

- Branch por feature, com o mesmo nome da pasta em `.specs/`: `feat/req-006-resolucao-questoes`.
- Commits: seguem a tlc (um por slice, Conventional Commits, validados pelo `check_commit.py`).
  O Kofi só acrescenta: o escopo é o domínio (`questoes`, `simulados`, `checkout`) e os IDs vão no corpo:
  ```
  feat(questoes): entrega gabarito só após a resposta

  Fecha QUEST-03, QUEST-04 (REQ-006)
  ```
- Um PR por feature, aberto depois que o `validate_verification.py` da tlc sai com 0.
- Push, merge, force-push e deploy: só com pedido do dev para aquela ação (regra da tlc).

## 6. Checklist do PR

- [ ] Spec e tasks aprovadas pelo dono (linhas `**Approved**:` presentes)
- [ ] `validate_verification.py` saiu com 0; Verifier rodou (de preferência o agente do outro dev, se não houver sub-agentes)
- [ ] `pnpm lint`, `typecheck`, `test`, `jscpd` e `knip` passam, sem problemas novos fora da linha de base
- [ ] Nenhuma função ou componente duplicado; só bibliotecas de `bibliotecas.md`
- [ ] Mudanças que afetam o outro dev aprovadas no `design.md` (seção 3)
- [ ] Nenhum termo proibido na UI do aluno; nenhum dado pessoal, cartão, CPF ou prompt em log
- [ ] Descrição do PR cita a pasta da feature e os REQ/RN/NFR atendidos

## 7. Manter as skills sincronizadas

A cópia oficial da `kofi-cacd` fica em `.agents/skills/kofi-cacd/`. Depois de editá-la, rode:

```bash
node scripts/sync-skills.mjs
```

O script copia `.agents/skills/` para `.claude/skills/`. Commite as duas pastas juntas.
A `tlc-spec-driven` é instalada em cada ferramenta pelo seu dono (ver `LEIA-ME-SKILLS.md`); os dois
devem usar a **mesma versão** (5.1.0 quando esta skill foi escrita).
