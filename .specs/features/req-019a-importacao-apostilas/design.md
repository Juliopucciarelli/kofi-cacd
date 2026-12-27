# req-019a-importacao-apostilas Design

**Spec**: `.specs/features/req-019a-importacao-apostilas/spec.md`
**Status**: Draft
**Reviewed**: review.md

---

## Architecture Overview

O importador de apostilas é o importador comum da `018a` com um tipo novo, `conteudos`. A diferença está na entrada: no lugar de um CSV, vêm vários `.md`. O navegador lê os arquivos escolhidos e manda um JSON `{ concursoId, arquivos: [{ nome, conteudo }] }` (escolha do dono na fase Design: "JSON com a lista (Recommended)"). A confirmação guarda a lista, serializada em JSON, em `importacoes.conteudo`; o job a lê de novo, valida contra o banco do momento e grava numa transação só, em pacotes. O CRUD é um conjunto de rotas `rotaAdmin` sobre `conteudos`, com as regras no core e as escritas, com a auditoria, em `db/consultas/conteudos.ts`.

```mermaid
flowchart LR
  A[Admin escolhe .md] -->|JSON arquivos| P[POST .../conteudos/importacoes/previa]
  P --> S1[previaImportacaoApostilas]
  S1 --> C1[core: lerEnvioApostilas + validarApostilas + analisarApostilas]
  S1 --> D1[db: lerReferenciasApostilas, listarApostilasParaComparar]
  A -->|mesmo JSON| K[POST .../conteudos/importacoes]
  K --> S2[iniciarImportacao tipo conteudos]
  S2 --> D2[db: criarImportacao conteudo = JSON]
  S2 --> Q[(pg-boss conteudos.importar)]
  Q --> W[worker: importarApostilas]
  W --> C1
  W --> D3[db: gravarImportacaoApostilas via gravarImportacao]
  T[Tela /admin/conteudos] --> U[GET .../importacoes/ultima]
  T --> L[GET /api/v1/admin/conteudos lista]
  T --> E[POST, PATCH, DELETE apostila]
  E --> S3[servidor/conteudos/apostilas.ts]
  S3 --> D4[db: criarApostila, editarApostila, excluirApostila]
```

**Onde as regras rodam.** Nome do arquivo, trilha, código, título, duração, as recusas, a comparação novo/alterado/igual, a versão e o bloqueio da exclusão rodam no core ou em `db/consultas` (testados por unidade e integração). Filtro, busca, ordenação, paginação e contagem da lista rodam na consulta SQL. A tela só mostra o que a API devolve.

---

## Code Reuse Analysis

### Existing Components to Leverage

| Component | Location | How to Use |
| --- | --- | --- |
| `criarImportacao`, `lerImportacao`, `ultimaImportacao`, `gravarImportacao`, `iniciarProcessamento`, `registrarAvancoImportacao`, `marcarImportacaoFalhou` | `packages/db/src/consultas/importacoes.ts` | Estender `TipoImportacao` com `'conteudos'`, `ACOES_DO_TIPO.conteudos` e `tipoDaLinha`; o resto vale como está (trava por concurso, presa há 1 h, tudo ou nada) |
| `processarImportacao`, `TENTATIVAS_IMPORTACAO` | `apps/worker/src/jobs/importacao.ts` | Generalizar `PassosImportacao.ler` e `analisar` do `LeituraCsv`/`LinhaCsv` para uma `Leitura<L>` genérica; o Raio X e as questões passam `L = LinhaCsv` |
| `iniciarImportacao`, `TipoDeImportacao` | `apps/web/servidor/importacao/iniciar-importacao.ts` | O mesmo: `ler` devolve `Leitura<unknown>` e `totalLinhas` é o número de itens lidos; o `tipo` passa a aceitar `'conteudos'`; `TipoDeImportacao` ganha `erroEmAndamento?: CodigoErro` (padrão `importacao_em_andamento`), e o tipo `conteudos` passa `importacao_apostilas_em_andamento` (review R3) |
| `garantirConcurso`, `escolherConcurso`, `LIMITE_CORPO_IMPORTACAO_BYTES` | `apps/web/servidor/importacao/concursos.ts` | Como estão. O limite de corpo (75 MB) cobre 25 MB de Markdown com o escape do JSON |
| `ultimaImportacaoDoTipo` | `apps/web/servidor/importacao/ultima-importacao.ts` | Com tipo `'conteudos'` |
| `emPacotes` | `packages/core/src/importacao/pacotes.ts` | Ganha o tamanho como parâmetro: `emPacotes(itens, tamanho = TAMANHO_PACOTE_IMPORTACAO)`; o Raio X e as questões seguem com 500, as apostilas passam 50 (um `.md` chega a 138 KB, e 500 dariam ~70 MB por pacote) (review R2) |
| `LIMITE_ARQUIVO_IMPORTACAO_BYTES` | `packages/core/src/constantes.ts` | O limite de 25 MB vale para a soma dos arquivos do envio (CONTEUDO-07, Q9) |
| `ImportadorCsv` | `apps/web/app/admin/(painel)/_importacao/importador-csv.tsx` | Estender: `aceita`, `multiplos` e `montarCorpo(arquivos)`; com um `.csv` continua como está (testes da `017a` e da `018a` sem mudança) |
| `TelaImportacao`, `AcompanhamentoDeImportacao`, `PainelPrevia`, `GrupoDeTotais`, `Totais` | `apps/web/app/admin/(painel)/_importacao/` | Como na tela de questões; as recusadas por arquivo ganham uma tabela própria no painel da prévia. `AcompanhamentoDeImportacao` ganha a prop `unidadePacote` (padrão "500 linhas", e o texto do Raio X e das questões não muda); as apostilas passam "50 apostilas" (review R6) |
| `rotaAdmin` | `apps/web/servidor/rotas/rota.ts` | Todas as rotas novas |
| `registrarAuditoria`, `ACOES`/rótulos | `packages/db/src/consultas/auditoria.ts`, `packages/core/src/auditoria/acoes.ts` | Ações `conteudos.*` novas com os rótulos de CONTEUDO-23; a entidade `conteudos` entra no tipo da entidade |
| `TabelaDados`, `Paginacao`, `CabecalhoPagina`, `MenuAcoes`, `ModalConfirmacao`, `Formulario`, `CampoTexto`, `CampoSelecao`, `EstadoVazio`, `Selo`, `useFeedback` | `packages/ui/src/componentes/` | Lista, filtros, formulário de criação e edição, exclusão com confirmação |
| `DISPONIVEIS` | `apps/web/navegacao/disponibilidade.ts` | Somar `'admin-conteudos'` (o item "Conteúdos" já existe em `itens.ts`) |
| `f_unaccent` | função do banco (criada nas migrations, BASE-12) | Busca sem acento na lista |

### Integration Points

| System | Integration Method |
| --- | --- |
| `importacoes` | `tipo_ativo = 'conteudos'`; `conteudo` = JSON da lista de arquivos; `arquivo_nome` = "N arquivos .md"; `total_linhas` = número de arquivos; `log_erros_json` = arquivos recusados `{ arquivo, motivo }` |
| `conteudos`, `conteudo_assuntos` | Tabelas existentes, sem migration. Uma linha em `conteudo_assuntos` por apostila (o subtópico do nome) |
| `conclusoes_aula` | Só leitura: a exclusão confere se há linha da apostila |
| pg-boss | Fila nova `conteudos.importar`, registrada em `apps/worker/src/fila.ts` com `TENTATIVAS_IMPORTACAO` |

---

## Components

### Contratos - `packages/contracts/src/conteudos.ts`

- `ArquivoMd = { nome: string (1..260), conteudo: string }`
- `ImportacaoApostilasReq = { concursoId: uuid, arquivos: ArquivoMd[] }` (a lista vazia passa no schema e é recusada pelo core com o motivo de CONTEUDO-07)
- `ArquivoRecusadoRes = { arquivo: string, motivo: string }`
- `PreviaImportacaoApostilasRes` = `{ tipo: 'recusado', motivo }` | `{ tipo: 'previa', novas, alteradas, iguais, porTrilha: { iniciante, avancado }, recusadas: ArquivoRecusadoRes[] }`
- `UltimaImportacaoRes.recusadas` (em `importacao.ts`) passa a `z.array(z.union([LinhaRecusadaRes, ArquivoRecusadoRes]))`; no db, `ResumoImportacao.recusadas`, `GravacaoImportacao.recusadas` e o `concluirImportacao` passam a `LinhaRecusada | ArquivoRecusado` (review R4)
- `ListaApostilasReq = { concursoId: uuid, pagina?: int ≥ 1, trilha?: trilha, status?: status, q?: string (2..100) }`
- `ApostilaResumoRes = { id, codigo, titulo, trilha, status, duracaoMin, versao }`; `ListaApostilasRes = { linhas, pagina, totalPaginas, total }`
- `CriarApostilaReq = { concursoId: uuid, subtopicoId: uuid, trilha, corpoMd: string (1..) }`
- `EditarApostilaReq = { titulo: string (1.., sem limite, Q18), duracaoMin: int (5..999), status, corpoMd: string (1..) }`
- `ApostilaRes = ApostilaResumoRes & { corpoMd, subtopico: { codigo, nome } }` (só para o Admin)

### Core - `packages/core/src/conteudos/`

- **Purpose**: as regras puras do envio, de cada arquivo e da comparação.
- **Interfaces**:
  - `lerEnvioApostilas(arquivos: ArquivoMd[]): Leitura<ArquivoMd>` - recusa o envio inteiro (CONTEUDO-07): lista vazia, nome que não termina em `.md`, soma de bytes UTF-8 acima de `LIMITE_ARQUIVO_IMPORTACAO_BYTES`.
  - `lerConteudoGuardado(conteudo: string): Leitura<ArquivoMd>` - para o job e a confirmação: `JSON.parse` da lista guardada e `lerEnvioApostilas`.
  - `validarApostilas(arquivos, referencias: { subtopicos: ReadonlyMap<string, string> }): { validas: ApostilaDaImportacao[], recusadas: ArquivoRecusado[] }` - CONTEUDO-03 a CONTEUDO-06, nessa ordem por arquivo, e as derivações de CONTEUDO-09.
  - `lerApostila(corpo: string): { titulo, corpoMd, duracaoMin } | { motivo }` - tira o BOM, confere UTF-8 (U+FFFD), caractere nulo, a linha "# " e o tamanho do título, e calcula a duração; a usam `validarApostilas` e a criação manual (CONTEUDO-18).
  - `duracaoPelasPalavras(corpo: string): number` - Assumptions da spec.
  - `codigoDaApostila(subtopico: string, trilha): string` - `<subtópico>-INICIANTE` / `-AVANCADO`.
  - `analisarApostilas(validas, existentes: ReadonlyMap<codigo, { corpoMd }>): { novas, alteradas, iguais, porTrilha }` - igual é o `corpo_md` idêntico (CONTEUDO-10, CONTEUDO-11).
  - `pacotesDeApostilas`, `FILA_IMPORTAR_APOSTILAS = 'conteudos.importar'`, `TAMANHO_PACOTE_APOSTILAS = 50`.
- **Reuses**: `emPacotes`, `LIMITE_ARQUIVO_IMPORTACAO_BYTES`; a `Leitura<L>` genérica sai de `importacao/ler-csv.ts` (`LeituraCsv = Leitura<LinhaCsv>`).

### Consultas - `packages/db/src/consultas/conteudos.ts`

- `lerReferenciasApostilas(concursoId)` - subtópicos de nível 3: código → id.
- `listarApostilasParaComparar(concursoId, codigos)` - código, `corpo_md`.
- `gravarImportacaoApostilas(importacao, analise, aoAvancar)` - sobre `gravarImportacao` (tipo `'conteudos'`). Os pacotes são todas as válidas, de 50 em 50, e a classificação de cada uma sai do próprio banco, no momento da escrita (review R5): um `INSERT ... ON CONFLICT (concurso_id, codigo) DO UPDATE SET titulo, corpo_md, duracao_estimada_min, versao = conteudos.versao + 1, updated_at = now() WHERE conteudos.corpo_md IS DISTINCT FROM EXCLUDED.corpo_md RETURNING id, (xmax = 0) AS inserida`. Linha inserida conta como criada e ganha o vínculo em `conteudo_assuntos` no mesmo pacote; linha atualizada conta como alterada, sem tocar em status, `amostra_free` e vínculo (CONTEUDO-10); sem linha devolvida, o Markdown era igual e ela conta como mantida, sem nenhuma escrita (CONTEUDO-11). As contagens gravadas no fechamento são as desse acúmulo, não as da análise: `GravacaoImportacao.contagens` passa a aceitar uma função lida no fechamento (`ContagensImportacao | (() => ContagensImportacao)`); o Raio X e as questões seguem passando o objeto. Com isso, uma criação, edição ou exclusão manual no meio do job não quebra nada: a linha criada à mão vira conflito e atualização (ou mantida), a excluída volta a ser inserida, e a trava de linha do Postgres ordena a escrita do job e a do CRUD; o CRUD não pega a trava da importação.
- `listarApostilas(filtros)` - SQL com `WHERE concurso_id` + trilha + status + `f_unaccent(codigo || ' ' || titulo) ILIKE f_unaccent('%' || q || '%')`, `ORDER BY codigo`, `LIMIT 50 OFFSET`, e o `count(*)` com os mesmos filtros (CONTEUDO-16, CONTEUDO-17). O `%` e o `_` do termo são escapados.
- `lerApostila(id)`.
- `criarApostila(dados, ator)` - numa transação: confere o subtópico de nível 3 do concurso, insere com o `ON CONFLICT (concurso_id, codigo) DO NOTHING` e, sem linha inserida, `ErroDominio('apostila_ja_existe')`; vínculo e auditoria `conteudos.criado` na mesma transação.
- `editarApostila(id, dados, ator)` - `SELECT ... FOR UPDATE`, `versao + 1` só quando `corpo_md` muda, auditoria `conteudos.editado` com antes e depois (sem o Markdown, só o tamanho), mesma transação.
- `excluirApostila(id, ator)` - `SELECT ... FOR UPDATE` na apostila, `EXISTS` em `conclusoes_aula`; com leitura, `ErroDominio('apostila_ja_lida')`; sem, `DELETE` (o vínculo cai pelo `ON DELETE CASCADE`) e auditoria `conteudos.excluido` na mesma transação (CONTEUDO-20).

### Worker - `apps/worker/src/jobs/conteudos-importar.ts`

- `importarApostilas({ importacaoId })` = `processarImportacao` com `ler = lerConteudoGuardado`, `analisar` = referências + `validarApostilas` + existentes + `analisarApostilas`, `gravar = gravarImportacaoApostilas`. Registrado em `fila.ts` com `TENTATIVAS_IMPORTACAO`.

### Serviços - `apps/web/servidor/conteudos/`

- `previaImportacaoApostilas(req)` - `garantirConcurso`, `lerEnvioApostilas`, referências, validação e comparação; não grava (N3).
- `iniciarImportacaoApostilas(req, pedido, url)` - `iniciarImportacao` com `{ tipo: 'conteudos', fila, ler: lerConteudoGuardado }`, `conteudo = JSON.stringify(arquivos)`, `arquivoNome = "<n> arquivos .md"`. Com outra em andamento, `ErroDominio('importacao_apostilas_em_andamento')` (CONTEUDO-14).
- `painelConteudos(concursoPedido, filtros)` - `escolherConcurso`, `listarApostilas`, `ultimaImportacaoDoTipo('conteudos')`.
- `criarApostilaDoAdmin`, `editarApostilaDoAdmin`, `excluirApostilaDoAdmin`, `lerApostilaDoAdmin` - core (`lerApostila`, `codigoDaApostila`) + consultas. O `rotaAdmin` não leva os `detalhes` de um `ErroDominio` ao navegador (`rota.ts:83-86`), então cada recusa de CONTEUDO-05/06 na criação tem código próprio em `CODIGOS_ERRO`, status 400, com a mensagem exata da spec: `apostila_sem_titulo`, `apostila_fora_utf8`, `apostila_caractere_nulo`, `apostila_titulo_longo` (review R1). `lerApostila` devolve o código junto com o motivo; a importação usa o motivo, a criação lança o código. A tela mostra a mensagem do erro no campo Markdown.

### Rotas - `apps/web/app/api/v1/admin/conteudos/`

| Rota | Método | Serviço |
| --- | --- | --- |
| `importacoes/previa` | POST | `previaImportacaoApostilas` (`limiteCorpoBytes: LIMITE_CORPO_IMPORTACAO_BYTES`) |
| `importacoes` | POST | `iniciarImportacaoApostilas` (mesmo limite) |
| `importacoes/ultima` | GET | `ultimaImportacaoDoTipo` |
| `/` | GET, POST | lista, criação |
| `[id]` | GET, PATCH, DELETE | leitura, edição, exclusão |

### Telas - `apps/web/app/admin/(painel)/conteudos/`

- `page.tsx` - `CabecalhoPagina` "Conteúdos"; `TelaImportacao` com o `ImportadorCsv` estendido (`aceita=".md,text/markdown"`, `multiplos`, rótulo "Arquivos .md das apostilas") e o painel da prévia de apostilas; abaixo, a lista: `BarraBusca` + `BarraFiltros` (trilha, status) + `TabelaDados` + `Paginacao`, estado na URL com `nuqs`; botão "Nova apostila"; `MenuAcoes` por linha com "Editar" e "Excluir" (`ModalConfirmacao` com código e título, CONTEUDO-21).
- `nova/page.tsx` e `[id]/page.tsx` - formulário (`react-hook-form` + `CriarApostilaReq`/`EditarApostilaReq`): subtópico (`CampoSelecao` com busca, as ~389 opções de nível 3), trilha (`CampoRadio`), Markdown (`CampoTextoLongo`); na edição, título, duração (`CampoTexto` numérico), status (`CampoRadio`) e Markdown.
- **Componentes novos do catálogo** (a primeira spec que precisa deles): `BarraBusca`, `BarraFiltros` + `ChipFiltro`, `CampoTextoLongo`, `CampoRadio`, e a busca dentro de `CampoSelecao` (prop `comBusca`). Nenhum existente faz busca, filtros removíveis ou texto longo.
- **Estados**: carregando (`loading.tsx`), erro (`error.tsx` com `EstadoErro`), vazio ("Nenhuma apostila neste concurso.", e, com filtros, `EstadoVazio` com "Limpar filtros"), sem permissão (a casca do Admin redireciona, CONTEUDO-22). Feedback: sucesso de criar, editar e excluir por `useFeedback().sucesso`; erros do servidor no campo (`detalhes.campo`) ou no `useFeedback().erro`; chaves novas no catálogo de mensagens.

---

## Data Models

Uma migration, `9_titulo_apostila_sem_limite` (Q18): `conteudos.titulo` passa de `varchar(300)` a `text`. Colunas usadas de `conteudos`: `id`, `concurso_id`, `codigo`, `titulo`, `trilha`, `duracao_estimada_min`, `corpo_md`, `status`, `versao`, `created_at`, `updated_at` (`amostra_free` fica no padrão, AD-017). `conteudo_assuntos (conteudo_id, assunto_id)`.

```typescript
interface ApostilaDaImportacao {
  arquivo: string;           // nome do .md, para as recusas e o relatório
  codigo: string;            // DI-1.A-INICIANTE
  subtopicoCodigo: string;   // DI-1.A
  subtopicoId: string;
  trilha: 'iniciante' | 'avancado';
  titulo: string;
  corpoMd: string;           // sem o BOM
  duracaoMin: number;
}
```

Códigos de erro novos em `core/erros.ts`: `importacao_apostilas_em_andamento` (409, a mensagem de CONTEUDO-14), `apostila_ja_existe` (409, CONTEUDO-18), `apostila_ja_lida` (409, CONTEUDO-20), e os três de CONTEUDO-05/06 na criação manual (400): `apostila_sem_titulo`, `apostila_fora_utf8`, `apostila_caractere_nulo` (o `apostila_titulo_longo` saiu com a Q18).

---

## Error Handling

- Ordem por arquivo (CONTEUDO-03 a CONTEUDO-06): nome → subtópico → UTF-8 e caractere nulo → título → repetição no envio. A primeira recusa vale; a repetição compara o código (subtópico + trilha) só com os arquivos ainda aceitos e recusa do segundo aceito em diante (Q17): um primeiro recusado por outro motivo não impede o segundo válido.
- Edição (CONTEUDO-19, Q16): `editarApostilaDoAdmin` confere o Markdown novo com o caractere nulo e o U+FFFD de `lerApostila` (sem exigir a linha "# ") e lança `apostila_caractere_nulo` ou `apostila_fora_utf8` antes de abrir a transação.
- O envio inteiro (CONTEUDO-07) é conferido antes de qualquer arquivo, na prévia, na confirmação e no job.
- O job relê os subtópicos e as apostilas existentes no momento em que roda: um subtópico removido depois da prévia vira recusa, não erro.
- Erro inesperado na gravação: relançado só com o código do Prisma, como na `018a` (o Markdown não vai para o Sentry); esgotadas as tentativas, `marcarImportacaoFalhou` (CONTEUDO-13).

---

## Must never

| # | Mechanism |
| --- | --- |
| N1 | Todas as rotas usam `rotaAdmin` (401 sem sessão, 403 para aluno) e a página está sob a casca do Admin; testes de rota com sessão de aluno e sem sessão (CONTEUDO-22) |
| N2 | O vínculo sai do código do nome validado contra os subtópicos de nível 3 do concurso (core + referências relidas na transação); a inserção da apostila e do vínculo vão no mesmo `INSERT`/transação, e a criação manual confere o subtópico na transação |
| N3 | A prévia só lê (serviço sem nenhuma escrita); a confirmação guarda a lista e o job valida de novo e grava só `validas`; recusadas só vão para `log_erros_json` |
| N4 | `excluirApostila` confere `conclusoes_aula` com a apostila travada (`FOR UPDATE`) e recusa; a reimportação e a edição nunca apagam linha de `conteudos` |

---

## Risks & Concerns

| Concern | Location (file:line) | Impact | Mitigation |
| --- | --- | --- | --- |
| A mensagem de `importacao_em_andamento` é a do Raio X ("para este concurso") e não serve para CONTEUDO-14 | `packages/core/src/erros.ts:25` | Mensagem errada na tela | Código novo `importacao_apostilas_em_andamento`; o de questões fica como está |
| `ResumoImportacao.recusadas` é tipado como linhas de CSV | `packages/db/src/consultas/importacoes.ts:114` | O tipo mente para as apostilas | União com `ArquivoRecusado` no db e no contrato; a tela de cada tipo mostra o seu |
| Pacote de 500 apostilas pesaria ~70 MB numa transação | `packages/core/src/importacao/pacotes.ts` | Memória e tempo do job | Pacotes de 50 |
| Busca com `f_unaccent ILIKE` sem índice | consulta nova | Lento em tabela grande | `conteudos` tem até ~720 linhas por concurso; índice fica para quando passar disso |
| `nuqs` não está instalado em `apps/web` | `apps/web/package.json` | Precisa de dependência | Está em `bibliotecas.md`; instalar respeitando o `minimumReleaseAge` do pnpm |

---

## Tech Decisions

| Decision | Choice | Rationale |
| --- | --- | --- |
| Envio dos `.md` | JSON com a lista de arquivos, guardado em `importacoes.conteudo` | Escolha do dono na fase Design; reusa `rotaAdmin`, o limite de corpo, a trava e o job |
| Pacote | 50 apostilas | Tamanho do Markdown |
| Igualdade na reimportação | `corpo_md` idêntico | O título e a duração saem do Markdown; o Markdown igual dá o mesmo título e a mesma duração |
| Edição na auditoria | Antes e depois sem o Markdown, só título, duração, status, versão e o tamanho do Markdown | O texto inteiro tornaria a auditoria enorme |
