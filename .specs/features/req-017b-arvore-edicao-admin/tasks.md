# req-017b-arvore-edicao-admin Tasks

**Approved**: 2026-12-28 - user: "Aprovo a spec e as tasks, pode seguir" (à pergunta "Você aprova a spec com Q13 e Q14, e as tasks S1 a S6 com os commits locais (um de docs e um por slice, sem push)?")

**Slice gate**: `pnpm exec vitest run --reporter=verbose <arquivos de teste novos ou tocados da slice>`
**Run unidade**: `pnpm exec vitest run --project unidade --reporter=verbose`
**Run integracao**: `pnpm exec vitest run --project integracao --reporter=verbose`
**Build**: `pnpm build; pnpm typecheck; pnpm lint; pnpm test; pnpm jscpd; pnpm knip`

Antes da S1, fora de slice: commit `docs(specs)` com spec, design, review e tasks. Sem migration e sem dependência nova. A chave do menu não muda: Raio X, Questões e Conteúdos já estão em `DISPONIVEIS`. A feature fecha com o `check_proofs.py` verde (AD-018).

## Slices

- [x] **S1** Raio X em colunas e exclusão em massa de nós, ponta a ponta - ARVORE-32, ARVORE-33, ARVORE-34, ARVORE-35, ARVORE-36, ARVORE-37, ARVORE-38, ARVORE-39
  Where:
  - `contracts/em-massa.ts` (`AcaoEmMassaReq`, `Recusado`, `MOTIVOS_RECUSA`, `ExclusaoRaioXRes`), `NoDoRaioX` em `contracts/raiox.ts`; `MOTIVOS_RECUSA_EM_MASSA` no catálogo de `packages/ui`;
  - `travarImportacoesDoConcurso` em `consultas/importacoes.ts` (e `gravarImportacao` passa a chamá-la); `listarArvore`, `excluirAssuntos` e `REFERENCIAS_DE_ASSUNTO` em `consultas/raiox.ts`; teste de cobertura contra o `pg_constraint`;
  - `assuntos.excluido` e a entidade `'assuntos'` na auditoria; `servidor/raiox/arvore.ts` (com o `logger.error` do recálculo); `POST /api/v1/admin/raiox/exclusoes`;
  - `colunas-raiox.tsx` na página do Raio X; a linha da `017b` em `front-graficos-e-arvores.md` (`.agents`, depois `node scripts/sync-skills.mjs`).
- [x] **S2** Lista de questões com filtros e seleção da página - ARVORE-40, ARVORE-41, ARVORE-42
  Where: `trechoSemAcento` em `consultas/busca.ts`; `ListaQuestoesReq`/`ListaQuestoesRes`; `listarQuestoes`; `listarQuestoesDoAdmin`; `GET /api/v1/admin/questoes`; a prop `selecao` em `TabelaDados` (e o registro em `front-componentes-e-layout.md`); `useSelecaoDaPagina` e `barra-em-massa.tsx` em `_em-massa/`; `lista-questoes.tsx`, `parametros-lista.ts` e `painelQuestoes` com a lista.
- [x] **S3** Exclusão em massa de questões: apagar a sem uso, desativar a em uso - ARVORE-43, ARVORE-44, ARVORE-45
  Where: `ExclusaoQuestoesRes`; `excluirQuestoes` e `REFERENCIAS_DE_QUESTAO` com o teste de cobertura; `questoes.apagada`, `questoes.desativada`; `excluirQuestoesDoAdmin`; `POST questoes/exclusoes`; `resumo-em-massa.tsx`; o "Excluir" com `ModalConfirmacao` em `lista-questoes.tsx`.
- [ ] **S4** Mover questões para outro subtópico - ARVORE-46, ARVORE-47, ARVORE-48, ARVORE-57
  Where: `MoverReq`, `MovimentoRes`; `moverQuestoes`; `questoes.movida`; `moverQuestoesDoAdmin`; `POST questoes/movimentos`; `modal-mover.tsx` (Frente → Item → Subtópico); `arvore` em `painelQuestoes`.
- [ ] **S5** Apostilas: seleção, exclusão e movimento em massa - ARVORE-49, ARVORE-50, ARVORE-51, ARVORE-52
  Where: `excluirNaTx` (e `excluirApostila` passa a usá-la), `excluirApostilas`, `moverApostilas`; `conteudos.movido`; `servidor/conteudos/em-massa.ts`; `POST conteudos/exclusoes` e `conteudos/movimentos`; seleção, barra e os dois modais em `lista-apostilas.tsx`; `arvore` em `painelConteudos`.
- [ ] **S6** Regras comuns às seis rotas: limites, não encontrado, acesso e dado de aluno intacto - ARVORE-53, ARVORE-54, ARVORE-55, ARVORE-56
  Where: testes de integração que percorrem as 6 rotas (lote acima de 50, vazio, id inválido; item de outro concurso; sessão de aluno e sem sessão) e contam as tabelas de ARVORE-56 antes e depois das cinco ações; ajustes de código que esses testes apontarem.

## Handoff

**Settled mid-build:** none
**Dispatched:** none
**Walked:** none
