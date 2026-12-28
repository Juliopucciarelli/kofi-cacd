# req-019a-importacao-apostilas Tasks

**Approved**: 2026-12-27 - user: "ok, aprovado" (à pergunta "Você aprova a spec revista e estas 7 partes da req-019a? A aprovação autoriza commits locais na `main`, sem push: um commit dos documentos antes da S1 e depois um por parte.")

**Slice gate**: `pnpm exec vitest run --reporter=verbose <arquivos de teste da slice>`
**Run unidade**: `pnpm exec vitest run --project unidade --reporter=verbose`
**Run integracao**: `pnpm exec vitest run --project integracao --reporter=verbose`
**Build**: `pnpm build; pnpm typecheck; pnpm lint; pnpm test; pnpm jscpd; pnpm knip`

Antes da S1, fora de slice: commit `docs(specs)` com spec, design, review, tasks e a AD-017 em `.specs/STATE.md`. Uma migration, `9_titulo_apostila_sem_limite` (S6, Q18), nas duas bases. Uma dependência nova, `nuqs` em `apps/web` (S5), instalada sem passar por cima do `minimumReleaseAge` do pnpm. Os testes escrevem os `.md` de amostra no próprio teste; os 720 arquivos da carga editorial só entram na C1. As slices que mexem no importador comum (S1, S3, S4) rodam também os testes ARVORE-* e IMPQ-* (`packages/core/src/raiox/`, `packages/core/src/questoes/`, `packages/db/src/consultas/raiox.integration.test.ts`, `packages/db/src/consultas/questoes*.integration.test.ts`, `apps/worker/src/jobs/raiox-importar*.test.ts`, `apps/worker/src/jobs/questoes-importar*.test.ts`, `apps/web/app/admin/(painel)/raiox/`, `apps/web/app/admin/(painel)/questoes/`, `apps/web/app/api/v1/admin/raiox/`, `apps/web/app/api/v1/admin/questoes/`), que provam que o Raio X e as questões não mudaram.

## Slices

- [x] **S1** Prévia de apostilas ponta a ponta: escolher o concurso, enviar vários `.md` e ver novas, alteradas, iguais e recusadas por nome, sem gravar nada; o item "Conteúdos" disponível no menu - CONTEUDO-01, CONTEUDO-03, CONTEUDO-07, CONTEUDO-24
  Where:
  - a `Leitura<L>` genérica em `core/importacao/ler-csv.ts` (`LeituraCsv = Leitura<LinhaCsv>`);
  - `contracts/conteudos.ts` (`ArquivoMd`, `ImportacaoApostilasReq`, `ArquivoRecusadoRes`, `PreviaImportacaoApostilasRes`);
  - `core/conteudos/` (`lerEnvioApostilas`, `codigoDaApostila`, a trilha pelo nome, `analisarApostilas`);
  - `db/consultas/conteudos.ts` (`lerReferenciasApostilas`, `listarApostilasParaComparar`);
  - `servidor/conteudos/` (prévia), rota `importacoes/previa`;
  - `ImportadorCsv` com `aceita`, `multiplos` e `montarCorpo`; página `admin/(painel)/conteudos/` com o painel da prévia de apostilas; `'admin-conteudos'` em `DISPONIVEIS`.

  Gate also runs: os testes ARVORE-* e IMPQ-* listados acima, `apps/web/app/admin/(painel)/_casca/casca-admin.test.tsx`, `apps/web/app/(aluno)/_casca/casca-aluno.test.tsx`.
- [x] **S2** As regras de cada arquivo na prévia: subtópico do Raio X, título, codificação, caractere nulo, tamanho do título e repetição no envio - CONTEUDO-04, CONTEUDO-05, CONTEUDO-06
  Where: `validarApostilas`, `lerApostila` e `duracaoPelasPalavras` em `core/conteudos/` (ordem de design.md, Error Handling).
- [x] **S3** Confirmar: importação "Em andamento", job do worker em pacotes de 50, gravação das novas com o vínculo e a tela de acompanhamento - CONTEUDO-02, CONTEUDO-08, CONTEUDO-09, CONTEUDO-15
  Where:
  - `TipoImportacao` com `'conteudos'`, `ACOES_DO_TIPO.conteudos` e `tipoDaLinha` em `db/consultas/importacoes.ts`; `ResumoImportacao.recusadas` e `UltimaImportacaoRes.recusadas` com a união de `ArquivoRecusado`;
  - `lerConteudoGuardado`, `FILA_IMPORTAR_APOSTILAS`, `TAMANHO_PACOTE_APOSTILAS` e `emPacotes` com o tamanho; `gravarImportacaoApostilas` com o `INSERT ... ON CONFLICT` e as contagens acumuladas (`GravacaoImportacao.contagens` como função);
  - `unidadePacote` no `AcompanhamentoDeImportacao`;
  - `PassosImportacao` com `Leitura<L>` em `apps/worker/src/jobs/importacao.ts`; `conteudos-importar.ts` e o registro em `fila.ts`;
  - `iniciarImportacao` com `Leitura<unknown>` e o tipo `'conteudos'`; serviço e rotas `importacoes` e `importacoes/ultima`;
  - ações `conteudos.importacao_*` em `core/auditoria/acoes.ts` (a confirmação e o fechamento as gravam; o teste CONTEUDO-23 fica na S7).

  Gate also runs: os testes ARVORE-* e IMPQ-* listados acima, `apps/worker/src/fila.integration.test.ts`, `packages/core/src/auditoria/acoes.test.ts`.
- [x] **S4** Reimportação segura, falha e concorrência: alteradas com `versao + 1`, iguais sem toque, apostilas fora do envio intactas, tudo ou nada e o 409 - CONTEUDO-10, CONTEUDO-11, CONTEUDO-12, CONTEUDO-13, CONTEUDO-14
  Where: o `DO UPDATE ... WHERE corpo_md IS DISTINCT FROM` em `gravarImportacaoApostilas`; `aoEsgotar` do job de apostilas; `importacao_apostilas_em_andamento` em `core/erros.ts` e `erroEmAndamento` em `TipoDeImportacao`.

  Gate also runs: os testes ARVORE-* e IMPQ-* listados acima.
- [x] **S5** Lista de apostilas com busca, filtros e paginação no servidor - CONTEUDO-16, CONTEUDO-17
  Where: `ListaApostilasReq`/`ListaApostilasRes`; `listarApostilas` com `f_unaccent` e o escape de `%` e `_`; `painelConteudos`; rota `GET /api/v1/admin/conteudos`; `BarraBusca`, `BarraFiltros` + `ChipFiltro` em `packages/ui`; `nuqs` em `apps/web` e o estado da lista na URL; estados vazio, vazio com filtros, carregando e erro.
- [x] **S6** Criar e editar apostila - CONTEUDO-18, CONTEUDO-19
  Where: `CriarApostilaReq`, `EditarApostilaReq`, `ApostilaRes`; `criarApostila` (`ON CONFLICT DO NOTHING`, `apostila_ja_existe`), `editarApostila` (`FOR UPDATE`, versão só com o Markdown novo), `lerApostila`; os códigos `apostila_sem_titulo`, `apostila_fora_utf8`, `apostila_caractere_nulo` (e a migration `9_titulo_apostila_sem_limite`, Q18); serviços; rotas `POST /` e `GET`/`PATCH [id]`; páginas `nova/` e `[id]/`; `CampoTextoLongo`, `CampoRadio` e `comBusca` no `CampoSelecao` em `packages/ui`.
- [x] **S7** Excluir com confirmação, acesso negado a quem não é Admin e a auditoria de tudo - CONTEUDO-20, CONTEUDO-21, CONTEUDO-22, CONTEUDO-23
  Where: `excluirApostila` (`FOR UPDATE`, `conclusoes_aula`, `apostila_ja_lida`), rota `DELETE [id]`; `MenuAcoes` e `ModalConfirmacao` na lista; as ações `conteudos.criado/editado/excluido` com os rótulos; os testes de rota sem sessão e com sessão de aluno em todas as rotas de `api/v1/admin/conteudos/` e o teste da página.

  Gate also runs: `packages/core/src/auditoria/acoes.test.ts`, `apps/web/servidor/rotas/rota.integration.test.ts`.

## Checks

**C1** - Carga real: o dono importa em `/admin/conteudos`, na base `kofi`, as 720 apostilas de `03_Apostilas_Livro_Vivo_720/` em levas de até 25 MB, acompanha os pacotes e vê "Concluída" em cada leva; os 7 arquivos sem linha "# " aparecem como recusados com "Sem título (# ) na primeira linha"; a base termina com 713 apostilas, cada uma com um vínculo ao subtópico do nome (CONTEUDO-05, CONTEUDO-08, CONTEUDO-09)
Proof: walk feito pelo dono na `kofi` (só ele escreve nessa base fora das migrations), com o worker rodando

## Handoff

**Settled mid-build:**
- S1: o dono aprovou trocar as asserções de CASCA-08 (`DISPONIVEIS` com `admin-conteudos`) e CASCA-17 (links com "Conteúdos"): "Pode trocar (Recommended)".
- S1: `CampoArquivo` ganha `multiplos` (vários arquivos, com a quantidade e o tamanho somado abaixo do campo); o design não o citava. A recusa e as contagens novas, alteradas e iguais das prévias vão para `contracts/importacao.ts` (`PreviaRecusada`, `CONTAGENS_DA_PREVIA`), que a prévia de questões passa a usar: o `jscpd` acusava o trecho repetido.
- S2: os testes da rota da prévia da S1 passaram a usar um concurso com subtópicos (`criarConcursoComSubtopicos`), porque a regra de CONTEUDO-04 recusaria os arquivos; as asserções não mudaram. A duração pelas palavras fica para a S3, com CONTEUDO-09, que a grava.
- S3: o dono aprovou acrescentar `duracaoMin: 5` ao valor esperado do teste CONTEUDO-05 de `ler-apostila.test.ts`, que passa a devolver a duração: "Pode acrescentar (Recommended)".
- S3: o pacote só insere (`createManyAndReturn` com `skipDuplicates`); a que já existe conta como mantida. O `INSERT ... ON CONFLICT DO UPDATE` de design.md entra na S4, com CONTEUDO-10 e CONTEUDO-11. O relançamento do erro sem o conteúdo sai de `questoes.ts` para `erroSemConteudo` em `importacoes.ts`, usado pelas questões e pelas apostilas, e a rota da última importação vira `rotaDaUltimaImportacao(tipo)` para questões e apostilas: o `jscpd` acusava as duas cópias. `ArquivoRecusadoRes` mora em `contracts/importacao.ts`, porque `UltimaImportacaoRes` o usa.
- S4: o pacote vira um só `INSERT ... SELECT FROM unnest(...) ON CONFLICT (concurso_id, codigo) DO UPDATE ... WHERE corpo_md IS DISTINCT FROM EXCLUDED.corpo_md RETURNING (xmax = 0)`; o vínculo com o subtópico nasce só para as inseridas. O 409 com texto próprio vem de `TipoDeImportacao.erroEmAndamento` (padrão `importacao_em_andamento`, as apostilas passam `importacao_apostilas_em_andamento`). `JOB_IMPORTAR_APOSTILAS` volta a ser exportado, porque o teste da falha o usa. O dono aprovou acrescentar o código novo à lista de BASE-40 em `erros.test.ts`: "Pode acrescentar (Recommended)".
- S5: `nuqs` 2.10.3 em `apps/web`, com o `NuqsAdapter` em `provedores.tsx`; os parsers da URL (`parametros-lista.ts`, de `nuqs/server`) servem à página do servidor (`createLoader`), à lista no navegador (`useQueryStates` com `shallow: false`) e aos links da `Paginacao` (`createSerializer`). `ChipFiltro` fica dentro de `barra-filtros.tsx`, sem exportar. O destaque do termo buscado (sem acento) mora em `lista-apostilas.tsx`. O auxiliar `teste/pagina-importacao.tsx` envolve a página no `NuqsTestingAdapter`; as asserções das páginas do Raio X e das questões não mudaram. A busca de 1 letra fica de fora no serviço; na rota GET, o contrato a recusa com 400. O botão "Nova apostila" entra com a S6.
- S6: o texto "Título com mais de 300 caracteres" esbarrou no CASCA-33 (número de 3 dígitos na tela) e no CASCA-32 (texto da tela igual ao da API); o dono decidiu (Q18): "PERMITA QUALQUER TAMANHO DE TÍTULO NA API E NA BASE DE DADOS E RESOLVA ESSA QUSTÃO". Entra a migration `9_titulo_apostila_sem_limite` (`conteudos.titulo` como `text`), aplicada na `kofi_test` e na `kofi`; a recusa sai de `lerApostila` e do contrato, e os testes CONTEUDO-06 da S2 (`ler-apostila.test.ts`, `apostilas.test.ts`) passam a provar que o título longo é aceito, sem perder asserção. O dono aprovou acrescentar os códigos novos a BASE-40 na S6 e na S7: "Pode acrescentar (Recommended)". `lerApostila` segue devolvendo só o motivo; o código de erro de cada motivo sai de `CODIGO_DA_RECUSA`, e as asserções da S2 sobre o motivo não mudaram. `ApostilaRes` leva o `concursoId`, para a volta à lista. `classesBotao` passa a sair de `@kofi/ui`; a linha de erro do campo vira `ErroDoCampo`/`useErroDoCampo` em `moldura-campo.tsx`, usada também pelo `CampoRadio`; `CampoTexto` (com `tipo="number"`), `CampoTextoLongo` e `CampoRadio` levam o valor inicial no HTML do servidor, como o `CampoSelecao`. O código da apostila na lista é o link da edição; o `MenuAcoes` entra na S7. A confirmação ao sair com o formulário alterado não entrou.
- S7: o alvo da linha em `/admin/auditoria` (`alvoDe` em `servidor/admins/listar-auditoria.ts`) passa a ler também o `codigo` de `depois`/`antes`, depois do `email`. A auditoria guarda da apostila código, título, duração, status, versão e o tamanho do Markdown, nunca o Markdown; `editarApostila` calcula a versão nova antes do `UPDATE`, para a auditoria gravar a mesma. `excluirApostila` responde com `{ id }` (`ApostilaExcluidaRes`). O menu da linha tem "Editar" e "Excluir"; o texto da confirmação é "Excluir <código>, <título>? A apostila sai do concurso e não volta.". O dono aprovou acrescentar a coluna "Ações" às células esperadas do teste CONTEUDO-16 da página, sem tirar nenhuma: "Pode acrescentar (Recommended)". A suíte inteira acusou o CASCA-32 de `ferramentas/erros-tipos.test.ts` vermelho desde a S4: os catálogos de exemplo `ferramentas/exemplos/tipos/catalogo-completo.ts` e `catalogo-incompleto.ts` não tinham os códigos novos da feature, e o gate das slices não roda `ferramentas/`. Os sete códigos entram nos dois exemplos, como nas features anteriores; as asserções do teste não mudaram.
- Depois da S7: o `check_proofs.py` acusou o teste CONTEUDO-17 da busca (`lista-apostilas.test.tsx`) intermitente com a suíte cheia (falhou em 1 de 2 e em 3 de 3 rodadas). Uma sonda mostrou que, no `NuqsTestingAdapter`, o termo da URL oscila antes de assentar, e o campo o acompanha até terminar vazio. O dono decidiu: "Esperar o campo vazio (Recommended)". A última asserção passa a esperar o campo vazio com `waitFor`. Não bastou: em 2 de 3 rodadas o Esc caiu com o termo da URL vazio no meio da oscilação, a `BarraBusca` não mandou limpar e a URL ficou em `q=dip`. O dono decidiu: "Esc limpa se há texto (Recommended)". O Esc e o "Limpar busca" passam a chamar `aoBuscar('')` quando o campo ou a URL têm termo; um termo digitado e ainda não buscado também volta à página 1. Na rodada seguinte do `check_proofs.py` (6be0f52), o teste ainda falhou: uma volta atrasada da URL põe o termo de novo no campo, e a espera de 300 ms o reenvia. O dono decidiu: "Pula esse teste e deixa como está. Vamos agilizar". O teste fica como está, sem `skip`, e segue intermitente com a suíte cheia; o `Run unidade` pode sair vermelho por ele.
**Dispatched:** Verifier, 2026-12-27, sobre 6be0f52 (diff 8a256d5..6be0f52)
**Walked:** none
