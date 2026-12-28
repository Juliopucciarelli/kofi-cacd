# Fluxo de trabalho do Kofi CACD

O projeto tem um desenvolvedor, que trabalha com o Claude Code. Toda tarefa usa as duas skills:

- **`tlc-spec-driven`** (pública, Tech Leads Club): o processo. Specify → Design → Tasks → Execute → Validate.
- **`kofi-cacd`** (deste repositório): as regras do projeto, aplicadas em cada fase da tlc.

## 1. Fontes de verdade (nesta ordem)

1. `docs/engenharia/PRD_Kofi_CACD_v2.1.md` (PRD oficial)
2. `.specs/features/<feature>/spec.md` aprovada (o que a feature faz, com os desvios da PRD aprovados)
3. `packages/contracts` (schemas Zod: o contrato entre telas e servidor)
4. `docs/engenharia/` (domínio, padrões de código, bibliotecas, este arquivo)
5. `.specs/STATE.md` (decisões de projeto `AD-NNN`)

Se o agente encontrar um conflito entre o código e a PRD, ele **para e pergunta**. Não escolhe sozinho.

## 2. Features da Onda 1

A `tlc-spec-driven` constrói em **slices verticais**: cada slice atravessa banco, servidor e tela.
Ordem, dependências e tamanhos estão em `docs/engenharia/roteiro-onda-1.md`.

| Feature (`.specs/features/...`) | REQ | Marco | Fase atual |
|---|---|---|---|
| `req-000a-fundacao` | — | M0 | Concluída |
| `req-000b-casca-e-design-system` | — | M0 | Concluída |
| `req-029-controle-acesso` | REQ-029 | M1 | Concluída |
| `req-015-auth-admin` | REQ-015 | M1 | Concluída |
| `req-028a-landing-legal-faq` | REQ-028 (parte P0) | M1 | Adiada (AD-013) |
| `req-001-login-google-lgpd` | REQ-001 | M1 | Concluída |
| `req-017a-arvore-carga-edital` | REQ-017 (carga) | M1 | Concluída (C1 feita na `kofi`; ferramenta renomeada para "Raio X", AD-015) |
| `req-018a-importacao-questoes` | REQ-018 (importação) | M1 | Concluída sem a carga real: C1 pulada pelo dono, a `kofi` segue sem questões; discursivas como tipo de `questoes` (AD-016) |
| `req-019a-importacao-apostilas` | REQ-019 (apostilas) | M1 | Concluída sem a carga real: C1 (as 720 na `kofi`) pendente com o dono; título sem limite de tamanho (Q18, migration 9); Free vê 8 apostilas quaisquer (AD-017) |
| `req-023a-planos-e-precos` | REQ-023 (preços) | M2 | Não iniciada |
| `req-011a-modal-destravamento` | REQ-011 (modal) | M2 | Não iniciada |
| `req-011b-checkout-pix-ativacao` | REQ-011 (Pix) | M2 | Não iniciada |
| `req-012a-minha-assinatura` | REQ-012 (tela) | M2 | Não iniciada |
| `req-005-base-conhecimento` | REQ-005 | M2 | Não iniciada |
| `req-006-resolucao-questoes` | REQ-006 | M2 | Não iniciada |
| `req-007a-raiox-edital` | REQ-007 (Raio-X e bibliografias) | M2 | Não iniciada |
| `req-007b-livro-vivo` | REQ-007 (leitor) | M2 | Não iniciada |
| `req-019b-importacao-flashcards-discursivas` | REQ-019 (só flashcards; as discursivas entram pela `018a`, AD-016) | M3 | Não iniciada |
| `req-004a-cronograma-assistente` | REQ-004 (assistente e motor) | M3 | Não iniciada |
| `req-020a-simulados-montagem` | REQ-020 (montagem) | M3 | Não iniciada |
| `req-009-simulado-dois-turnos` | REQ-009 | M3 | Não iniciada |
| `req-010a-pos-simulado-resultado` | REQ-010 (resultado) | M3 | Não iniciada |
| `req-033-flashcards-fsrs` | REQ-033 | M3 | Não iniciada |
| `req-032b-caderno-erros` | REQ-032 (Caderno de Erros) | M3 | Não iniciada |
| `req-008-treino-livre` | REQ-008 | M3 | Não iniciada |
| `req-035a-idiomas-motor-ia` | REQ-035 (motor) | M4 | Não iniciada |
| `req-036a-discursivas-acervo-redacao` | REQ-036 (acervo) | M4 | Não iniciada |
| `req-004b-cronograma-agenda-recalculo` | REQ-004 (agenda) | M4 | Não iniciada |
| `req-035b-idiomas-frentes-e-relatorio` | REQ-035 (frentes) | M4 | Não iniciada |
| `req-032a-meu-caderno` | REQ-032 (Meu Caderno) | M4 | Não iniciada |
| `req-011c-checkout-cartao-parcelado` | REQ-011 (cartão) | M4 | Não iniciada |
| `req-012b-arrependimento-estorno` | REQ-012 (7 dias) | M4 | Não iniciada |
| `req-010b-pos-simulado-benchmark` | REQ-010 (benchmark) | M4 | Não iniciada |
| `req-010c-erros-simulado-caderno` | REQ-010 (conversão) | M4 | Não iniciada |
| `req-036b-discursivas-correcao-ia` | REQ-036 (correção) | M4 | Não iniciada |
| `req-023b-vouchers` | REQ-023 e 11 (vouchers) | M5 | Não iniciada |
| `req-030-upgrade-proporcional` | REQ-030 | M5 | Não iniciada |
| `req-012c-vigencia-avisos-conciliacao` | REQ-012 (vigência) | M5 | Não iniciada |
| `req-011d-nfse` | REQ-011 (NFS-e) | M5 | Não iniciada |
| `req-003a-tela-inicial-descoberta` | REQ-003 (Estado 1) | M5 | Não iniciada |
| `req-003b-tela-inicial-rotina` | REQ-003 (Estado 2) | M5 | Não iniciada |
| `req-002-boas-vindas` | REQ-002 | M5 | Não iniciada |
| `req-021-alertas-admin` | REQ-021 | M5 | Não iniciada |
| `req-014-alertas-aluno` | REQ-014 | M5 | Não iniciada |
| `req-019c-gestao-atualidades` | REQ-019 e 34 (Admin) | M5 | Não iniciada |
| `req-034-atualidades` | REQ-034 (aluno) | M5 | Não iniciada |
| `req-022a-alunos-e-cortesias` | REQ-022 (alunos) | M6 | Não iniciada |
| `req-022b-pedidos-lgpd` | REQ-022 (LGPD) | M6 | Não iniciada |
| `req-022c-estorno-excepcional` | REQ-022 (estorno) | M6 | Não iniciada |
| `req-020b-simulados-metricas` | REQ-020 (métricas) | M6 | Não iniciada |
| `req-018b-gestao-e-retificacao-questoes` | REQ-018 (gestão) | M6 | Não iniciada |
| `req-026-configuracoes-gerais` | REQ-026 | M6 | Não iniciada |
| `req-016-multi-concurso` | REQ-016 | M6 | Não iniciada |
| `req-027-bancas-e-editais` | REQ-027 | M6 | Não iniciada |
| `req-031-feriados` | REQ-031 | M6 | Não iniciada |
| `req-017b-arvore-edicao-admin` | REQ-017 (edição) | M6 | Não iniciada |
| `req-000c-prontidao-lancamento` | — | M6 | Não iniciada |
| `req-024-nps-admin` | REQ-024 | M7 | Não iniciada |
| `req-025a-metricas-produto` | REQ-025 (produto e receita) | M7 | Não iniciada |
| `req-025b-metricas-custo-ia` | REQ-025 (IA) | M7 | Não iniciada |
| `req-013-nps-aluno` | REQ-013 | M7 | Não iniciada |
| `req-028b-central-ajuda` | REQ-028 (P1) | M7 | Não iniciada |

- Ao começar ou concluir uma feature, atualize a "Fase atual" dela nesta tabela. Feature nova, fora da
  lista: adicione a linha.
- A spec e as tasks são aprovadas pelo dev, com as palavras dele registradas no arquivo.

## 3. Git

- Todo o trabalho fica na `main`. Não há branch por feature nem PR.
- Commits: seguem a tlc (um por slice, Conventional Commits, validados pelo `check_commit.py`).
  O Kofi só acrescenta: o escopo é o domínio (`questoes`, `simulados`, `checkout`) e os IDs vão no corpo:
  ```
  feat(questoes): entrega gabarito só após a resposta

  Fecha QUEST-03, QUEST-04 (REQ-006)
  ```
- Migrations: uma por feature; nunca edite uma migration que já foi para o GitHub.
- Toda migration nova roda nas duas bases locais, por padrão e sem pedido a cada vez (decisão do dev,
  2026-12-23): a `kofi_test` pelo globalSetup dos testes e a `kofi` por `prisma migrate deploy` com a
  `DATABASE_URL` de `apps/web/.env.local`. Seed, script e qualquer outra escrita na `kofi` seguem só com pedido.
- Push, force-push e deploy: só com pedido do dev para aquela ação (regra da tlc).

## 4. Checklist antes do push

- [ ] Spec e tasks aprovadas pelo dev (linhas `**Approved**:` presentes)
- [ ] `check_proofs.py` verde no último commit de código (sem Verifier, AD-018)
- [ ] `pnpm lint`, `typecheck`, `test`, `jscpd` e `knip` passam, sem problemas novos fora da linha de base
- [ ] Nenhuma função ou componente duplicado; só bibliotecas de `bibliotecas.md`
- [ ] Nenhum termo proibido na UI do aluno; nenhum dado pessoal, cartão, CPF ou prompt em log
- [ ] "Fase atual" da feature atualizada na tabela da seção 2

## 5. Manter as skills sincronizadas

A cópia oficial da `kofi-cacd` fica em `.agents/skills/kofi-cacd/`. Depois de editá-la, rode:

```bash
node scripts/sync-skills.mjs
```

O script copia `.agents/skills/` para `.claude/skills/`. Commite as duas pastas juntas.
