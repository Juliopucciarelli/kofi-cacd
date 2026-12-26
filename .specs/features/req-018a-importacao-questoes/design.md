# req-018a-importacao-questoes Design

**Spec**: `.specs/features/req-018a-importacao-questoes/spec.md`
**Status**: Draft
**Reviewed**: review.md

---

## Architecture Overview

O dono escolheu "Extrair peças comuns (Recommended)": o que o importador do Raio X (`017a`) tem de genérico sai para um domínio `importacao` em cada camada, e o Raio X passa a usá-lo sem mudar o comportamento (os testes ARVORE-* continuam como estão). Questões escrevem só o que é delas: validação das linhas, comparação com o banco, gravação dos pacotes e o painel da prévia.

```mermaid
flowchart TD
  A[Admin em /admin/questoes] -->|CSV como texto| P[POST /api/v1/admin/questoes/importacoes/previa]
  P --> SP[servidor/questoes: previaImportacaoQuestoes]
  SP --> L[core/importacao: lerCsv]
  SP --> R[db/consultas/questoes: referencias + listarQuestoesDoConcurso]
  SP --> AN[core/questoes: analisarCsvQuestoes]
  A -->|mesmo corpo| C[POST /api/v1/admin/questoes/importacoes]
  C --> SI[servidor/importacao: iniciarImportacao tipo=questoes]
  SI --> CI[db/consultas/importacoes: criarImportacao]
  SI --> F[(pg-boss questoes.importar)]
  F --> J[worker jobs/questoes-importar]
  J --> AN
  J --> G[db/consultas/importacoes: gravarImportacao + questoes: gravarQuestoesEmPacote]
  A -->|a cada 2 s| U[GET /api/v1/admin/questoes/importacoes/ultima]
```

**Discursivas (AD-016, depois da S1).** O dono incluiu um terceiro tipo, `discursiva`, na mesma tabela e no mesmo CSV (spec Q15 a Q26). O fluxo não muda; mudam o banco (duas migrations), a validação de cada linha, a gravação das colunas novas, a comparação e os totais da tela. A seção "Discursivas" abaixo detalha cada ponto.

A ordem dentro do job é a do Raio X: ler o arquivo guardado, validar de novo contra o banco de agora (IMPQ-21), gravar o total de pacotes fora da transação, e então uma transação só com a trava consultiva, a releitura do status, os pacotes, a auditoria dos gabaritos trocados e o fechamento.

---

## Code Reuse Analysis

### O que sai do Raio X para `importacao` (extração, sem mudar o comportamento)

| Hoje | Vai para | Como o Raio X fica |
| --- | --- | --- |
| `core/raiox/ler-csv.ts` (`lerCsvRaioX`, `LinhaCsv`, `LeituraCsv`) | `core/importacao/ler-csv.ts`: `lerCsv(texto, { colunasObrigatorias, maximoLinhas? })` | `lerCsvRaioX(texto)` chama `lerCsv` com `COLUNAS_OBRIGATORIAS_RAIOX` e sem máximo |
| `LinhaRecusada` (`core/raiox/validar-linhas.ts`) | `core/importacao/linha-recusada.ts` | importa de lá |
| Corte em pacotes de 500 (`core/raiox/pacotes.ts`) | `core/importacao/pacotes.ts`: `emPacotes(itens)` e `TAMANHO_PACOTE_IMPORTACAO` | `pacotesDaImportacao` corta cada nível com `emPacotes` |
| `db/consultas/importacoes.ts` fixo em `'assuntos'` | o mesmo arquivo, com `tipo: TipoImportacao` (`'assuntos' \| 'questoes'`) em `criarImportacao`, `ultimaImportacao` e no fechamento; `ACOES_DO_TIPO[tipo]` dá as ações de auditoria; `gravarImportacao({ importacao, tipo, pacotes, contagens, recusadas, gravarPacote, antesDeConcluir? })` é a transação tudo ou nada com a trava | `gravarImportacaoRaioX` chama `gravarImportacao` com `gravarAssuntosEmPacote`; `falharNaTx` lê o `tipo_ativo` da própria linha |
| `contracts/raiox.ts`: corpo, última e confirmação | `contracts/importacao.ts`: `ImportacaoReq`, `UltimaImportacaoReq`, `UltimaImportacaoRes`, `ConfirmacaoImportacaoRes`, `LinhaRecusadaRes` | `raiox.ts` fica só com `PreviaImportacaoRaioXRes`; as rotas e telas do Raio X passam aos nomes genéricos |
| `servidor/raiox`: `garantirConcurso`, `LIMITE_CORPO_IMPORTACAO_BYTES`, `iniciarImportacaoRaioX`, `ultimaImportacaoRaioX`, a escolha do concurso em `painelRaioX` | `servidor/importacao/`: `garantirConcurso`, `LIMITE_CORPO_IMPORTACAO_BYTES`, `iniciarImportacao({ tipo, fila, ler }, pedido, databaseUrl)`, `ultimaImportacaoDoTipo(concursoId, tipo)`, `escolherConcurso(pedido)` | os serviços do Raio X viram chamadas de uma linha a esses |
| Job do Raio X (ler, validar de novo, contar pacotes, gravar) | `apps/worker/src/jobs/importacao.ts`: `processarImportacao(importacaoId, { ler, analisar, contarPacotes, gravar })` | `importarRaioX` chama `processarImportacao` e depois `atualizarAtlas` |
| `acompanhamento-importacao.tsx` (URL e chave do Raio X) | `apps/web/app/admin/(painel)/_importacao/acompanhamento-importacao.tsx` com `urlUltima` e `chave` nas props | a tela do Raio X passa a URL dela |
| Formulário concurso + arquivo + "Ver prévia" + "Confirmar importação" + avisos (`importador-raiox.tsx`) | `_importacao/importador-csv.tsx`: `ImportadorCsv` com `rotuloArquivo`, `rotaPagina`, `urlApi`, `rotulo`, `textoEmAndamento`, `esquemaPrevia` e `painelPrevia(previa)` | `ImportadorRaioX` passa os textos dele e o `PainelPrevia` do Raio X |
| `tela-raiox.tsx` (acompanhamento + importador com `key` de rodada) | `_importacao/tela-importacao.tsx`: `TelaImportacao` | `TelaRaioX` monta `TelaImportacao` |

Os testes da `017a` continuam nos arquivos e com as asserções de hoje. Os testes do acompanhamento e da tela que mudam de pasta junto com o componente vão como arquivos movidos, com os mesmos testes.

### O que já existe e é usado como está

| Componente | Local | Uso |
| --- | --- | --- |
| `rotaAdmin`, `acessoDaArea('admin')` | `apps/web/servidor/rotas/rota.ts`, `servidor/acesso/` | IMPQ-22 |
| `registrarJob` com `aoEsgotar` | `apps/worker/src/registrar-job.ts` | fila `questoes.importar`, IMPQ-16 |
| `enviarJob` | `@kofi/integracoes` | confirmação |
| `registrarAuditoria`, `rotuloDaAcao` | `db/consultas/auditoria.ts`, `core/auditoria/acoes.ts` | IMPQ-23, IMPQ-24 |
| `formatarDataHora` | `core/formatacao` | IMPQ-19 |
| `listarConcursos` | `db/consultas/raiox.ts` | escolha do concurso (IMPQ-01) |
| `Aviso`, `Botao`, `CampoArquivo`, `CampoSelecao`, `Formulario`, `TabelaDados`, `BarraProgresso`, `Selo`, `CabecalhoPagina` | `@kofi/ui` | tela; nenhum componente novo no catálogo |
| `apiCliente`, `ProvedorDados` | `apps/web/cliente/` | chamadas e polling |
| Índices `uq_questoes_concurso_codigo`, `uq_importacoes_uma_em_andamento`; CHECK `questoes_dificuldade_check` | `0_init/migration.sql` | N5, defesa no banco; os CHECKs de gabarito e alternativas dão lugar a `ck_questoes_por_tipo` (seção Discursivas) |

---

## Components

### core/questoes

- **Purpose**: validar cada linha do CSV de questões e comparar o arquivo com o banco.
- **Location**: `packages/core/src/questoes/`
- **Interfaces**:
  - `COLUNAS_OBRIGATORIAS_QUESTOES` e `lerCsvQuestoes(texto)` = `lerCsv(texto, { colunasObrigatorias, maximoLinhas: LIMITE_LINHAS_IMPORTACAO_QUESTOES })` (IMPQ-15; o limite de 20.000 vai para `constantes.ts`).
  - `validarLinhasQuestoes(linhas, referencias): { validas: QuestaoDaImportacao[]; recusadas: LinhaRecusada[]; codigosDoArquivo: Set<string> }` (IMPQ-05, IMPQ-06, IMPQ-12 a IMPQ-14, IMPQ-25). Primeiro erro da linha, como no Raio X.
  - `lerAlternativas(texto): { letra; texto }[] | Erro` - uma alternativa por linha começando por `X) `, 4 ou 5, de A em sequência (IMPQ-13). O formato é rígido (Q2): uma linha que não começa pela próxima letra recusa a questão; linhas vazias entre alternativas são ignoradas.
  - `analisarCsvQuestoes(linhas, existentes, referencias): AnaliseQuestoes` com `novas`, `alteradas`, `iguais`, `ausentes` (quantidade), `gabaritosTrocados` (`{ codigo, anterior, novo }`), `porTipo`, `porOrigem`, `recusadas` (IMPQ-02, IMPQ-08 a IMPQ-10).
  - `FILA_IMPORTAR_QUESTOES = 'questoes.importar'`.
- **Reuses**: `lerCsv`, `LinhaRecusada`, `emPacotes`.

`ReferenciasImportacao` = `{ siglaConcurso; subtopicos: ReadonlySet<string>; bancas: ReadonlyMap<sigla, id>; editais: ReadonlyMap<numero, id> }`, lido do banco pelo serviço e pelo job e passado ao core, que continua puro.

### db/consultas/questoes

- **Location**: `packages/db/src/consultas/questoes.ts`
- **Interfaces**:
  - `lerReferenciasImportacao(concursoId): Promise<ReferenciasImportacao>` - sigla do concurso, códigos dos subtópicos (nível 3), bancas por sigla, editais do concurso por número.
  - `listarQuestoesDoConcurso(concursoId): Promise<QuestaoDaImportacao[]>` - os campos comparados, `banca_sigla` e `edital_numero` de volta, `assuntos_codigos` com o principal primeiro e os demais por código, `alternativas_me` reescrito como `{ letra, texto }`, `data_avaliacao_vigencia` como `AAAA-MM-DD`.
  - `lerContextoGravacao(tx, concursoId): Promise<ContextoGravacao>` com `ContextoGravacao = { subtopicoIdPorCodigo: Map<string, string>; questaoPorCodigo: Map<string, { id: string; versao: number; gabarito: string | null }> }` (a discursiva tem gabarito nulo; troca de tipo conta como troca de gabarito, Q28): os subtópicos (só `nivel_arvore = 3`) e as questões do concurso, lidos **dentro da transação, depois da trava** (R1, R2).
  - `gravarQuestoesEmPacote(tx, concursoId, pacote, contexto): Promise<GabaritoTrocado[]>` - antes de gravar, confere que todo código de `assuntos_codigos` do pacote está em `subtopicoIdPorCodigo` e lança erro se não (vira IMPQ-16; protege o N2 de uma mudança do Raio X entre a análise e a gravação). `createManyAndReturn` das novas (acrescenta os ids em `questaoPorCodigo`), `update` das alteradas pelo id do contexto, com `versao: atual + 1` quando o gabarito difere do de `questaoPorCodigo` (IMPQ-10); para as questões do pacote, `deleteMany` de `questao_assuntos` filtrado pelos ids delas e `createMany` com os vínculos do arquivo, `principal` no primeiro (IMPQ-11). Devolve `{ codigo, questaoId, anterior, novo, versao }` de cada gabarito trocado, que `antesDeConcluir` grava na auditoria (IMPQ-24). Nunca apaga nem toca questões fora do pacote (N1).
  - `contarQuestoesPorTipo(concursoId)` (IMPQ-01).
- **Reuses**: `obterPrisma`, o padrão de `gravarAssuntosEmPacote`.

### servidor/questoes e rotas

- `servidor/questoes/previa-importacao-questoes.ts`: `garantirConcurso` → `lerCsvQuestoes` → referências e questões do banco → `analisarCsvQuestoes`; só leituras (IMPQ-03).
- `servidor/questoes/iniciar-importacao-questoes.ts`: `iniciarImportacao({ tipo: 'questoes', fila: FILA_IMPORTAR_QUESTOES, ler: lerCsvQuestoes }, …)`.
- `servidor/questoes/painel-questoes.ts`: `escolherConcurso` + `contarQuestoesPorTipo` + `ultimaImportacaoDoTipo(…, 'questoes')`.
- Rotas `app/api/v1/admin/questoes/importacoes/{route,previa/route,ultima/route}.ts` com `rotaAdmin` e `LIMITE_CORPO_IMPORTACAO_BYTES`.

### worker

- `apps/worker/src/jobs/questoes-importar.ts`: `importarQuestoes` = `processarImportacao` com `lerCsvQuestoes`, `lerReferenciasImportacao` + `listarQuestoesDoConcurso` + `analisarCsvQuestoes`, `emPacotes([...novas, ...alteradas])` e `gravarImportacaoQuestoes`. `JOB_IMPORTAR_QUESTOES` com as mesmas tentativas do Raio X; `registrarImportacaoDeQuestoes` em `fila.ts`.
- `gravarImportacaoQuestoes` (em `db/consultas/importacoes.ts` ou `questoes.ts`): `gravarImportacao` com `gravarQuestoesEmPacote` e, em `antesDeConcluir`, uma linha de auditoria `questoes.gabarito_alterado` por gabarito trocado (IMPQ-24), na mesma transação.

### Tela

- `app/admin/(painel)/questoes/page.tsx`: `acessoDaArea('admin')`, `CabecalhoPagina titulo="Questões"`, totais por tipo, `TelaQuestoes`.
- `questoes/tela-questoes.tsx`: `TelaImportacao` com o `ImportadorCsv` de questões (`rotuloArquivo="CSV de questões"`, `rotaPagina="/admin/questoes"`, `urlApi="/api/v1/admin/questoes/importacoes"`, `rotulo="Importação de questões"`).
- `questoes/painel-previa-questoes.tsx`: contagens (novas, alteradas, iguais, ausentes, recusadas), por tipo, por origem, a tabela dos gabaritos trocados e a das recusadas (`TabelaDados`).
- Menu: `itens.ts` já tem `admin-questoes` ("Questões", `/admin/questoes`); `disponibilidade.ts` passa a incluir a chave em `DISPONIVEIS` (IMPQ-26). CASCA-17 e CASCA-08 esperam o item novo disponível: troca de asserção a perguntar ao dono no S1, como na `017a`.
- Estados: carregando (botões com `carregando`), erro de rede (`useFeedback().erro`), arquivo recusado (`Aviso` perigo), vazio ("Nenhuma importação feita para este concurso."), sem permissão (redirect da área). Sem textos novos no catálogo além dos rótulos da tela.

---

### Discursivas (AD-016)

- **Migrations**, nas bases `kofi_test` e `kofi`, com o `schema.prisma` acompanhando:
  - `5_tipo_discursiva`: só `ALTER TYPE tipo_questao ADD VALUE 'discursiva'`. O Postgres recusa usar o valor novo na mesma transação que o criou, por isso o resto vai na migration seguinte.
  - `6_discursivas_em_questoes`:
    - `questoes` ganha `padrao_resposta text`, `disciplina varchar(64)`, `tipo_tarefa varchar(80)`, `idioma_resposta varchar(24)`, `limite_oficial varchar(120)`, `valor_pontos numeric(5,2)`, `nota_atualizacao_2026 text`, `rubrica_analitica_nc jsonb`, `avaliacao_linguistica_banca jsonb` e `cinco_versoes_ancora jsonb`, todas anuláveis e sem DEFAULT. O `pt-BR` vazio é posto pelo core, para a objetiva ficar com `NULL`. No fix pass, a migration `7_ampliar_fonte_e_limite` alarga `limite_oficial` para `varchar(255)` e `questao_fonte` para `varchar(80)` (IMPQ-32, Q30), e a `8_ampliar_caderno` alarga `caderno` para `varchar(255)` (Q33).
    - `gabarito` perde o `NOT NULL`.
    - `ck_questoes_me_alternativas` e `questoes_gabarito_check` dão lugar a `ck_questoes_por_tipo`. Na discursiva: gabarito e alternativas nulos; padrão, disciplina, tipo de tarefa, rubrica (`jsonb_typeof = 'array'`), avaliação (`'object'`) e âncoras (`'array'`) presentes. Na objetiva: gabarito em C, E, A, B, D, X; alternativas em lista quando de múltipla escolha; todas as colunas de discursiva nulas (N7).
    - Primeiro um `DO $$ … RAISE EXCEPTION` que para a migration se `discursivas_questoes` ou `discursivas_submissoes` tiver alguma linha (R14): nada some sem aviso.
    - Ordem do SQL (R8): `DROP CONSTRAINT discursivas_submissoes_discursiva_questao_id_fkey`; `RENAME COLUMN discursiva_questao_id TO questao_id`; `ADD CONSTRAINT discursivas_submissoes_questao_id_fkey FOREIGN KEY (questao_id) REFERENCES questoes(id) ON DELETE RESTRICT`; depois `DROP TABLE discursivas_questoes` (leva o gatilho `set_updated_at_discursivas_questoes`, o índice `idx_discursivas_concurso_disc_ano`, a unique e as FKs dela).
    - `schema.prisma` (R8): sai o model `discursivas_questoes` e as relações `discursivas_questoes[]` de `assuntos` e `concursos`; `discursivas_submissoes` passa a `questao_id` com `@relation(fields: [questao_id], references: [id], onDelete: Restrict, onUpdate: NoAction)`; `questoes` ganha `discursivas_submissoes[]` e as 10 colunas; `gabarito String? @db.Char(1)`; `tipo_questao` ganha `discursiva`. O teste BASE-11 (`prisma migrate diff` vazio) confere tabelas, colunas e FKs; o Prisma não modela CHECK, por isso só o teste IMPQ-31 protege `ck_questoes_por_tipo` (R7).
    - BASE-12 (`packages/db/prisma/ajustes.integration.test.ts:39-56`) passa a descontar a lista fechada do que a migration 6 remove (a tabela, o gatilho, o índice e os dois CHECKs) e a conferir `ck_questoes_por_tipo`, com a aprovação do dono (Q27, R5).
  - Um teste de integração lê `information_schema` e `pg_constraint` (IMPQ-31) e grava uma discursiva e uma objetiva incompletas para ver o CHECK recusar.
- **core/questoes/validar-linhas.ts**: a linha `discursiva` passa pelas regras de IMPQ-28. As JSON são lidas com `JSON.parse` dentro de `try`; a falha recusa a linha com um motivo fixo ("JSON inválido"), nunca com a mensagem do erro, que traz um trecho do texto (R12, N6). `valor_pontos` segue `^\d{1,3}(\.\d{1,2})?$`: ponto decimal, até 2 casas, de 0 a 999.99; vírgula ou 3 casas recusam com "Número de 0 a 999.99 com até 2 casas" (R10), para o valor gravado ser o do arquivo e a reimportação sair igual. Qualquer célula com U+0000 recusa a linha com "Caractere nulo no texto" (Q29). As objetivas passam por IMPQ-29: a primeira coluna de discursiva preenchida recusa a linha com "Coluna só de discursiva". `QuestaoDaImportacao` ganha as 10 colunas; as JSON entram já lidas como valor.
- **Comparação (IMPQ-09)**: as colunas JSON comparam pelo valor, com as chaves em qualquer ordem, porque o `jsonb` do banco reordena as chaves de um objeto. `listarQuestoesDoConcurso` lê com `$queryRaw` e `valor_pontos::float8`, como `listarAssuntosDoConcurso` faz com as incidências; o arquivo é lido com `Number()`, e os dois comparam como número.
- **Troca de tipo (Q28)**: aceita. `tipo`, gabarito e as colunas de cada tipo passam aos do arquivo (as de discursiva vão a `NULL` numa objetiva, e vice-versa, para o CHECK). Se o gabarito difere, inclusive nulo de um lado, a `versao` sobe e `questoes.gabarito_alterado` grava `anterior` ou `novo` nulo.
- **Erro no job (R13)**: `gravarImportacaoQuestoes` pega o erro do Prisma e lança `new Error('gravação das questões falhou (<code>)')` só com o código do erro, sem `meta` nem `detail`, que trazem a linha recusada pelo banco. Assim o Sentry e o log do worker não recebem o padrão de resposta.
- **Gravação**: `gravarQuestoesEmPacote` passa as 10 colunas (`Prisma.DbNull` nas JSON vazias). A `versao` só sobe quando o gabarito muda, e a discursiva não tem gabarito (Q25).
- **Sigilo (IMPQ-30, N6)**: só o servidor lê as quatro colunas, em `listarQuestoesDoConcurso` e na gravação. Os contratos da prévia, da confirmação e da última importação não as declaram, e o `rotaAdmin` descarta o que o schema de saída não declara (BASE-36). A tela mostra só contagens. As linhas recusadas levam linha, coluna e motivo, nunca o valor. Os testes procuram um texto-marca do padrão de resposta na resposta das rotas e no HTML da página.
- **Tela**: `contarQuestoesPorTipo` devolve também `discursiva`, e a página mostra o total "Discursiva" (IMPQ-01). A prévia conta as válidas por tipo com os três tipos (IMPQ-02).

## Data Models

Tabelas e colunas novas só as da seção "Discursivas"; fora delas, nada muda. `QuestaoDaImportacao` (core) tem os nomes das colunas de `questoes`, mais `banca_sigla`, `edital_numero` e `assuntos_codigos: string[]` (o primeiro é o principal). `importacoes.tipo_ativo = 'questoes'`.

Ações de auditoria novas em `ROTULOS_ACAO_AUDITORIA`: `questoes.importacao_iniciada`, `questoes.importacao_concluida`, `questoes.importacao_falhou`, `questoes.gabarito_alterado` (IMPQ-23, IMPQ-24).

---

## Error Handling

- Célula vazia (R4): em `validarLinhasQuestoes`, toda coluna opcional vazia, ou ausente do cabeçalho, vira `null`, menos `exclusiva_simulado`, `anulada` e `ativo`, que recebem os padrões (`não`, `não`, `sim`). A gravação passa `null` explícito em toda coluna, inclusive `status_vigencia` (que tem DEFAULT `'VIGENTE_2026'` no banco), e `listarQuestoesDoConcurso` devolve o `null` do banco; a comparação é entre esses valores.
- Trava (R2): `gravarImportacao` toma `pg_advisory_xact_lock(hashtext('importacao:' || concurso_id))` no lugar da trava pelo id da importação. A importação do Raio X e a de questões do mesmo concurso passam uma de cada vez, e duas execuções da mesma importação também (ARVORE-20, IMPQ-20 continuam cobertos: a segunda encontra a importação fora de "em andamento").
- Comparação (IMPQ-09): igualdade campo a campo, com `alternativas_me` comparado pela lista `{ letra, texto }` na ordem e os subtópicos pela lista ordenada (principal primeiro). Igual não gera `update`, então `updated_at` não muda.
- Dentro da transação do job, na ordem: trava consultiva da importação → releitura do status → pacotes → auditoria dos gabaritos trocados → fechamento com as contagens. Qualquer erro desfaz tudo (IMPQ-16); esgotadas as tentativas, `aoEsgotar` fecha como "falhou".
- O banco recusa por CHECK o que escapar do core (`ck_questoes_por_tipo` e a dificuldade); isso cai no IMPQ-16, não numa linha gravada pela metade.

---

## Must never

| # | Mechanism |
| --- | --- |
| N1 | `gravarQuestoesEmPacote` só insere ou atualiza as questões do pacote, que vêm só das linhas do arquivo; não há `delete` nem `update` de `ativo` sobre questões ausentes; o `deleteMany` de `questao_assuntos` filtra pelos ids do pacote. Teste IMPQ-08 confere uma ausente intacta. |
| N2 | `validarLinhasQuestoes` recusa a linha sem `assuntos_codigos`, com código repetido ou fora dos subtópicos do concurso (IMPQ-12); na transação, depois da trava por concurso, `gravarQuestoesEmPacote` confere de novo os códigos contra os subtópicos lidos ali e desfaz tudo se faltar um; a questão nova e os vínculos dela entram no mesmo pacote, na mesma transação. |
| N3 | `previaImportacaoQuestoes` só chama leituras (`listarConcursos`, `lerReferenciasImportacao`, `listarQuestoesDoConcurso`); o teste IMPQ-03 conta as linhas de `questoes`, `questao_assuntos`, `importacoes` e `auditoria` antes e depois. |
| N4 | `rotaAdmin` nas três rotas e `acessoDaArea('admin')` na página (IMPQ-22). |
| N6 | As quatro colunas sigilosas não estão em nenhum contrato de resposta; `rotaAdmin` corta da saída o que o schema não declara; a página mostra só contagens; a recusa leva linha, coluna e motivo, sem o valor. Teste IMPQ-30 procura um texto-marca do padrão de resposta nas rotas e no HTML. |
| N7 | `validarLinhasQuestoes` aplica IMPQ-13, IMPQ-28 e IMPQ-29; no banco, `ck_questoes_por_tipo` recusa a discursiva incompleta e a objetiva sem gabarito ou com coluna de discursiva, e o erro cai em IMPQ-16. |
| N5 | `UNIQUE(concurso_id, codigo)` em `questoes`; o índice parcial `uq_importacoes_uma_em_andamento` com `tipo_ativo = 'questoes'` e o `ON CONFLICT DO NOTHING` de `criarImportacao`; a trava consultiva no job (IMPQ-09, IMPQ-20). |

---

## Risks & Concerns

| Concern | Location (file:line) | Impact | Mitigation |
| --- | --- | --- | --- |
| A extração mexe no Raio X, que já está verificado | `packages/db/src/consultas/importacoes.ts:8`, `apps/web/app/admin/(painel)/raiox/` | Regressão na importação do Raio X | S1 faz só a extração, com os testes ARVORE-* intactos e verdes antes de qualquer código de questões |
| Transação de ~16 mil questões e ~16,5 mil vínculos | `importacoes.ts:10` (`TEMPO_TRANSACAO_MS` = 10 min) | Passar do tempo da transação ou do job (15 min) | `createManyAndReturn` por pacote e vínculos com `createMany`; um teste de integração mede uma carga de 2.000 linhas; o tempo real é observado na carga C1 |
| A prévia carrega todas as questões do concurso com os textos | `listarQuestoesDoConcurso` | Memória e tempo da requisição (~25 MB de texto) | Uma consulta só, sem N+1; 20.000 linhas é o teto da REQ-018 |
| Migration que remove `discursivas_questoes` e muda o CHECK de `questoes` | `packages/db/prisma/migrations/0_init/migration.sql:767`, `:1176` | Perder dado, ou quebrar o schema do Prisma | As duas tabelas estavam vazias nas duas bases (conferido em 2026-12-24); a migration para com `RAISE` se alguma tiver linha; roda primeiro na `kofi_test`; BASE-11 confere o `schema.prisma` e o teste IMPQ-31 confere o CHECK |
| Arquivo das 447 com âncoras e rubrica em JSON | conversão fora do repositório | O CSV passar de 25 MB | Cerca de 10 MB nos JSONs; as discursivas vão num arquivo só delas |
| Os itens "Questões" do menu e a disponibilidade mudam asserções de CASCA-17 e CASCA-08 | `apps/web/app/admin/(painel)/_casca/casca-admin.test.tsx`, `casca-aluno.test.tsx` | Teste existente alterado | Perguntar ao dono antes de trocar a asserção, como na `017a` |

---

## Tech Decisions

| Decision | Choice | Rationale |
| --- | --- | --- |
| Onde fica o genérico | Um domínio `importacao` em core, contracts, servidor, worker e `_importacao` na tela | Resposta do dono; `019a`/`019b` reusam |
| `ausentes` na prévia | Só a quantidade (IMPQ-02), não a lista de códigos | Até 16 mil códigos não cabem num aviso; o Raio X continua listando os dele |
| Vínculos numa questão existente | Troca pelos do arquivo só quando mudam | A comparação inclui `assuntos_codigos`; igual não regrava |
| Biblioteca nova | Nenhuma | `papaparse` já lê o CSV |
| Discursivas | Tipo `discursiva` de `questoes`, com colunas próprias; `discursivas_questoes` sai | AD-016 (Q16, Q17, Q20, Q22) |
| Enum novo | Uma migration só com o `ADD VALUE`, separada do resto | O Postgres não usa o valor novo na transação que o criou |
