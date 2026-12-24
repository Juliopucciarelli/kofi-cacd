# req-017a-arvore-carga-edital Tasks

**Approved**: 2026-12-24 - user: "sim, pode seguir" (à pergunta "Você aprova as 5 slices da req-017a e os commits locais (os documentos primeiro, depois um por slice)?")

**Slice gate**: `pnpm exec vitest run --reporter=verbose <arquivos de teste da slice>`
**Run unidade**: `pnpm exec vitest run --project unidade --reporter=verbose`
**Run integracao**: `pnpm exec vitest run --project integracao --reporter=verbose`
**Build**: `pnpm build; pnpm typecheck; pnpm lint; pnpm test; pnpm jscpd; pnpm knip`

Antes da S1, fora de slice: commit `docs(specs)` com spec, design, review, tasks e AD-014. A migration `4_importacao_arvore` entra na S1 e roda no `kofi_test` (globalSetup) e na `kofi` (`migrate deploy`), como manda o fluxo. Os testes usam um CSV de amostra pequeno, escrito no próprio teste; o CSV editorial real só entra na C1. Dependências novas: `papaparse` (+ tipos) em `packages/core` e `pg-boss` 12.43.0 em `packages/integracoes`, respeitando o `minimumReleaseAge` do pnpm.

## Slices

- [x] **S1** Prévia ponta a ponta: escolher o concurso, enviar o CSV e ver o resumo sem gravar nada - ARVORE-01, ARVORE-03, ARVORE-15, ARVORE-17, ARVORE-19, ARVORE-22, ARVORE-24
  Where:
  - migration `4_importacao_arvore` inteira (design.md, Data Models);
  - `packages/contracts/src/assuntos.ts`; `packages/core/src/arvore/` (`lerCsvArvore`, `analisarCsvArvore` com a comparação, `ROTULOS_FAIXA`);
  - `packages/db/src/consultas/arvore.ts` (`listarAssuntosDoConcurso`, `contarArvore`); `apps/web/servidor/assuntos/` (prévia e painel);
  - `rota.ts` com `limiteCorpoBytes`; rota `previa`; página `admin/(painel)/assuntos/` com `CampoSelecao` e `CampoArquivo`; `'admin-assuntos'` em `DISPONIVEIS`.

  Gate also runs: `apps/web/servidor/rotas/rota.integration.test.ts`, `apps/web/app/admin/(painel)/_casca/casca-admin.test.tsx`, `packages/db/prisma/ajustes.integration.test.ts`.
- [x] **S2** Regras de cada linha na prévia: validação, dedução do pai, cascata e nível imutável - ARVORE-02, ARVORE-10..14, ARVORE-30
  Where: `packages/core/src/arvore/` (validação em TypeScript, ver design.md, Contratos); o painel da prévia mostra recusadas, pais deduzidos e faixas.
- [x] **S3** Confirmar: importação "Em andamento", job do worker e gravação - ARVORE-04..07, ARVORE-28, ARVORE-29
  Where:
  - `packages/db/src/consultas/importacoes.ts` e `gravarAssuntosEmPacote`;
  - `packages/integracoes/src/fila/enviar-job.ts`; `FILA_IMPORTAR_ASSUNTOS` em `@kofi/core`;
  - `apps/worker/src/jobs/assuntos-importar.ts` e o registro em `fila.ts`; serviço e rota de confirmação.

  Gate also runs: `apps/worker/src/fila.integration.test.ts`.
- [x] **S4** Reimportação segura e o Atlas com a faixa do CSV - ARVORE-08, ARVORE-09, ARVORE-18, ARVORE-21
  Where: `atualizarAtlas` em `arvore.ts`, chamado pelo job.
- [x] **S5** Acompanhamento, falha, concorrência e auditoria - ARVORE-16, ARVORE-20, ARVORE-23, ARVORE-25..27
  Where:
  - `registrarJob` com `aoEsgotar`; `marcarImportacaoFalhou`; a importação presa há mais de 1 h (design.md, Error Handling);
  - `CODIGOS_ERRO.importacao_em_andamento` (e a lista de BASE-40, `MENSAGENS` e as fixtures de CASCA-32); ações e rótulos em `core/auditoria/acoes.ts`; `entidade: 'importacoes'` em `auditoria.ts`;
  - rota `ultima`, `BarraProgresso` e o acompanhamento com `refetchInterval` na tela.

  Gate also runs: `packages/core/src/erros.test.ts`, `ferramentas/*.test.ts`, `apps/worker/src/registrar-job*.test.ts`, os testes de ADMAUTH da auditoria.

- [x] **S6** Fix pass da verificação: limite das colunas numéricas e o BOM no arquivo guardado - ARVORE-31
  Where: `erroDosCampos` em `packages/core/src/arvore/validar-linhas.ts` (achado 1); leitura do arquivo em `importador-arvore.tsx` (achado 2, ARVORE-29).

## Checks

**C1** - Carga real: o dono importa em `/admin/assuntos` o CSV convertido (`assuntos_arvore_kofi_cacd_2026_v2_faixas_AD.csv`) na base `kofi`, acompanha os 3 pacotes e vê "Concluída" com 654 criados e 0 recusados; a `vw_atlas` tem os 377 subtópicos da 1ª fase com a letra do arquivo (ARVORE-04, ARVORE-18)
Proof: walk feito pelo dono na `kofi` (só ele escreve nessa base fora das migrations), com o worker rodando

## Handoff

**Settled mid-build:** S1, CASCA-17 (`apps/web/app/admin/(painel)/_casca/casca-admin.test.tsx`) passa a esperar "Administradores", "Auditoria" e "Árvore de Assuntos" no menu; o dono, à pergunta "Posso trocar a asserção do teste CASCA-17 (casca-admin.test.tsx) de ['Administradores', 'Auditoria'] para ['Administradores', 'Auditoria', 'Árvore de Assuntos'], já que o ARVORE-24 libera esse item no menu?", respondeu "Sim (Recommended)". S1, CASCA-08 (`apps/web/app/(aluno)/_casca/casca-aluno.test.tsx`) passa a esperar `'admin-assuntos'` na lista de `DISPONIVEIS`; o dono, à pergunta "Posso trocar essa asserção para ['inicio', 'admin-admins', 'admin-auditoria', 'admin-assuntos']? O resto do teste (o aluno só vê 'Tela Inicial') fica igual.", respondeu "Sim (Recommended)".
**Dispatched:** Verifier (validate.md), 2026-12-24, sobre o HEAD do commit que traz esta linha, depois do `check_proofs.py` em f887da0, diff 54698c2..HEAD; sem screens sub-agent (nenhum critério cita captura)
**Walked:** C1, 2026-12-24, feita pelo dono na base `kofi` com o worker rodando. 1ª tentativa: 500 na confirmação porque o worker não estava rodando contra a `kofi` (sem o schema `pgboss`); a importação fechou como "falhou", como previsto. 2ª tentativa, depois de subir o worker com `node --env-file=apps/web/.env.local apps/worker/dist/index.js`: "Concluída" em 3 s, 654 criados, 0 recusados; `vw_atlas` com 377 subtópicos (A 39, B 75, C 120, D 143). O dono: "Deu certo a importação, mas o status não atualizou sozinho quando concluiu". O log mostrou que o quadro "Última importação" atualizou; o aviso "Importação em andamento" do importador é que ficava na tela. Corrigido: ao terminar, o importador volta ao começo (teste ARVORE-25 em `tela-arvore.test.tsx`).
**Renamed:** depois da C1, a ferramenta passou a se chamar "Raio X" (Q19 da spec, AD-015); os caminhos dos slices acima são os do build, e a nota no topo de design.md diz onde estão hoje. CASCA-17 passa a esperar "Raio X" no lugar de "Árvore de Assuntos", CASCA-08 `'admin-raiox'` no lugar de `'admin-assuntos'` e ARVORE-24 o link "Raio X" para `/admin/raiox`: trocas de nome pedidas pelo dono ("Troque alguns termos da ferramenta no projeto todo", alcance "Tudo, inclusive código"), sem mudar o que cada teste prova.
