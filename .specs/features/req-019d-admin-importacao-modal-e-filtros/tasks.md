# req-019d-admin-importacao-modal-e-filtros Tasks

**Approved**: 2026-12-27 - user: "ok" (à pergunta "Você aprova as tasks (S1 a S5) e os commits locais, um de docs e um por etapa, sem push?")

**Slice gate**: `pnpm exec vitest run --reporter=verbose <arquivos de teste novos da slice>`
**Run unidade**: `pnpm exec vitest run --project unidade --reporter=verbose`
**Run integracao**: `pnpm exec vitest run --project integracao --reporter=verbose`
**Build**: `pnpm build; pnpm typecheck; pnpm lint; pnpm test; pnpm jscpd; pnpm knip`

Antes da S1, fora de slice: commit `docs(specs)` com spec, design, review e tasks. Sem migration e sem dependência nova. Os testes antigos que conferem o importador na página (CONTEUDO-01, IMPQ-01, ARVORE-01 e os de página e do acompanhamento) passam a abrir o modal antes de conferir, sem perder asserção (Q8); pelo Q10, eles não entram no gate das slices e rodam no `check_proofs.py` final e com o dono. A feature fecha com o `check_proofs.py` verde (AD-018).

## Slices

- [ ] **S1** Conteúdos com a lista como página principal e a importação no modal: "Importar" ao lado de "Nova apostila", o concurso no topo e no modal, o modal `lg` e o "Descartar a importação?" - ADMIMP-01, ADMIMP-02, ADMIMP-04, ADMIMP-05, ADMIMP-17, ADMIMP-18
  Where:
  - `Modal` com `tamanho` e o token `--container-modal-lg` em `packages/ui`;
  - `ModalImportacao` e `SeletorConcurso` em `_importacao/`; `aoMudarEstado` no `ImportadorCsv`;
  - `conteudos/page.tsx` e `TelaConteudos` dentro do modal;
  - o padrão do modal de importação em `front-componentes-e-layout.md` §5 (cópia oficial em `.agents/skills/kofi-cacd/`, `node scripts/sync-skills.mjs`).
- [ ] **S2** A faixa da última importação na página e o recarregar ao terminar - ADMIMP-03, ADMIMP-06
  Where: `useUltimaImportacao` e `FaixaUltimaImportacao` em `_importacao/`; `AcompanhamentoDeImportacao` usa o hook e deixa o `router.refresh()` para a faixa.
- [ ] **S3** Questões e Raio X no mesmo padrão - ADMIMP-07, ADMIMP-08, ADMIMP-09
  Where: `questoes/page.tsx`, `raiox/page.tsx`, `TelaQuestoes` e `TelaRaioX` dentro do modal; o acompanhamento próprio do Raio X (`raiox/acompanhamento-importacao.tsx`) sobre o hook.
- [ ] **S4** Filtro por frente na lista de apostilas - ADMIMP-15, ADMIMP-16
  Where: `ListaApostilasReq.frente`, `PARAMETROS_LISTA.frente`, `listarFrentes`, o `EXISTS` em `listarApostilas`, a frente descartada em `listarApostilasDoAdmin`, as frentes em `painelConteudos`, o filtro "Frente" em `ListaApostilas`.
- [ ] **S5** Frente e autossugestão do subtópico na "Nova apostila" - ADMIMP-10, ADMIMP-11, ADMIMP-12, ADMIMP-13, ADMIMP-14
  Where: `CampoAutocompletar` em `packages/ui`; `BuscaSubtopicosReq`, `SubtopicosRes`; `buscarSubtopicos` (e `trechoSemAcento`, também usado por `listarApostilas`); `buscarSubtopicosDoAdmin`; rota `GET /api/v1/admin/conteudos/subtopicos`; `paginaNovaApostila` com as frentes; o campo "Frente" e o `CampoSubtopico` no `FormularioNovaApostila`; `listarSubtopicosParaApostila` sai; a regra do autocompletar em `front-formularios-e-buscas.md`.

## Handoff

**Settled mid-build:** none
**Dispatched:** none
**Walked:** none
