# req-017a-arvore-carga-edital Design

**Spec**: `.specs/features/req-017a-arvore-carga-edital/spec.md`
**Status**: Draft
**Reviewed**: review.md

> **Renomeado depois da C1 (AD-015).** Os caminhos abaixo são os do build. Hoje: `/admin/assuntos` é `/admin/raiox`; `apps/web/app/admin/(painel)/assuntos/` é `.../raiox/` (`importador-raiox.tsx`, `tela-raiox.tsx`); `apps/web/app/api/v1/admin/assuntos/` é `.../admin/raiox/`; `apps/web/servidor/assuntos/` é `servidor/raiox/` (`*-raiox.ts`); `packages/core/src/arvore/` é `core/src/raiox/`; `packages/contracts/src/assuntos.ts` é `raiox.ts`; `packages/db/src/consultas/arvore.ts` é `raiox.ts`; `apps/worker/src/jobs/assuntos-importar.ts` é `raiox-importar.ts`; a fila `assuntos.importar` é `raiox.importar`; `Arvore` nos identificadores é `RaioX` (`analisarCsvRaioX`, `gravarImportacaoRaioX`, `contarRaioX`). A tabela `assuntos`, o `tipo_ativo` e os códigos de auditoria não mudaram.

---

## Architecture Overview

Abordagem escolhida pelo dono (spec, Q12 a Q16): prévia síncrona na requisição; confirmação cria a linha em `importacoes` com o CSV guardado e enfileira um job do pg-boss; o worker processa tudo numa transação, em pacotes de 500, gravando o avanço fora da transação para a tela acompanhar; ao final atualiza a `vw_atlas`.

```mermaid
sequenceDiagram
    participant T as Tela /admin/assuntos
    participant R as Rotas /api/v1/admin/assuntos/importacoes
    participant S as servidor/assuntos
    participant C as core/arvore
    participant D as db/consultas
    participant F as pg-boss
    participant W as worker assuntos.importar

    T->>R: POST .../previa {concursoId, arquivoNome, conteudo}
    R->>S: previaImportacaoArvore
    S->>D: listarAssuntosDoConcurso
    S->>C: analisarCsvArvore + compararArvore
    S-->>T: resumo (nada gravado)
    T->>R: POST .../importacoes {concursoId, arquivoNome, conteudo}
    R->>S: iniciarImportacaoArvore
    S->>D: criarImportacao (status em_andamento, conteudo, auditoria iniciada) - índice único parcial recusa a 2ª
    S->>F: send assuntos.importar {importacaoId}
    S-->>T: {id}
    loop a cada 2 s enquanto em_andamento
      T->>R: GET .../importacoes/ultima?concursoId
      R-->>T: status, pacotes processados/total, contagens
    end
    F->>W: job
    W->>D: lerImportacao (conteudo)
    W->>C: analisarCsvArvore + compararArvore (contra o banco agora)
    W->>D: gravarImportacaoArvore (uma transação; pacotes de 500; avanço fora da tx; status concluida + auditoria dentro da tx; conteudo guardado)
    W->>D: atualizarAtlas (REFRESH MATERIALIZED VIEW)
    Note over W,D: última tentativa falhou: marcarImportacaoFalhou (status falhou, conteudo guardado, auditoria falhou)
```

As regras (validação de linha, dedução do pai, cascata de recusa, diferença com o banco, rótulo da faixa) ficam em `packages/core/src/arvore/`, alcançadas por testes unitários; a prévia e o job usam as mesmas funções.

---

## Code Reuse Analysis

### Existing Components to Leverage

| Component | Location | How to Use |
| --- | --- | --- |
| `rotaAdmin` | `apps/web/servidor/rotas/rota.ts:164` | As três rotas; ganha a opção `limiteCorpoBytes` por rota (hoje fixo em 1 MB na linha 12), usada com 25 MB + folga do JSON. |
| `acessoDaArea('admin', …)` | `apps/web/servidor/acesso/decidir-acesso-pagina.ts` | Guarda da página `/admin/assuntos` (ARVORE-22), como em `admin/(painel)/admins/page.tsx`. |
| `registrarAuditoria` | `packages/db/src/consultas/auditoria.ts:62` | Três ações novas; `entidade` ganha `'importacoes'`. |
| `ROTULOS_ACAO_AUDITORIA` | `packages/core/src/auditoria/acoes.ts` | Rótulos das três ações (ARVORE-23); a tela de auditoria já os usa. |
| `registrarJob` | `apps/worker/src/registrar-job.ts` | Fila `assuntos.importar`; ganha `aoEsgotar(dados, erro)` chamado na última tentativa (ARVORE-16). |
| `DISPONIVEIS` | `apps/web/navegacao/disponibilidade.ts:10` | Entra `'admin-assuntos'` (ARVORE-24); o item já existe em `navegacao/itens.ts:52`. |
| `CabecalhoPagina`, `Botao`, `Aviso`, `TabelaDados`, `EstadoErro`, `useFeedback` | `packages/ui` | Tela. |
| `apiCliente` + `@tanstack/react-query` | `apps/web/cliente/` | Chamadas da tela e o acompanhamento com `refetchInterval` de 2 s enquanto `em_andamento`. |
| `formatarDataHora` | `@kofi/core` | Data da última importação (ARVORE-26). |
| Tabela `importacoes` | `schema.prisma:666`, PRD §3 | Registro da importação; recebe colunas novas. |

### Integration Points

| System | Integration Method |
| --- | --- |
| Postgres `assuntos` | Upsert por `(concurso_id, codigo)` (`uq_assuntos_concurso_codigo`), níveis 1→2→3 para resolver `pai_id` (PRD §3.3 item 2). |
| `vw_atlas` | Migration recria a view lendo `faixa_incidencia_ref`; o job dá `REFRESH` depois do commit. |
| pg-boss | Web envia com um cliente só de envio (`supervise`, `schedule` e `migrate` desligados, conferido em `pg-boss/dist/types.d.ts` 12.43.0); o worker cria a fila e processa. |

---

## Components

### Contratos (`packages/contracts/src/assuntos.ts`)

- `ImportacaoArvoreReq` `{ concursoId: uuid, arquivoNome: string ≤ 260, conteudo: string }` - prévia e confirmação usam o mesmo corpo.
- `PreviaImportacaoArvoreRes` `{ novos, alterados, iguais, paisDeduzidos: number; ausentes: string[]; porFaixa: {faixa, rotulo, total}[]; recusadas: {linha, coluna, motivo}[] }`.
- ~~`ImportacaoCriadaRes` `{ id }`~~ - mudado na S3: `ConfirmacaoImportacaoArvoreRes` `{ tipo: 'recusado', motivo } | { tipo: 'iniciada', id }`, como a prévia. O `ErroDominio('entrada_invalida')` não leva o motivo do ARVORE-15 até a tela (o `rotaAdmin` só repassa motivo do `sem_acesso`).
- `UltimaImportacaoArvoreReq` `{ concursoId }`; `ImportacaoArvoreRes` `{ id, status: 'em_andamento'|'concluida'|'falhou', criadaEm, admin: {nome}, pacotesProcessados, pacotesTotal, contagens: {criados, alterados, mantidos, recusados} | null, recusadas: [...] } | null`.
- ~~`LinhaCsvArvore`: schema Zod de uma linha~~ - mudado na S1: `packages/core` não depende de `zod` e a camada não importa `contracts`, então a validação de cada linha (tipos, limites de ARVORE-12/13/17, coluna e motivo) fica em TypeScript puro em `core/arvore/analisar-csv.ts`. O contrato descreve só as respostas da API.

### Regras (`packages/core/src/arvore/`)

- **Purpose**: tudo que decide o resultado da importação, sem banco.
- **Interfaces**:
  - `lerCsvArvore(texto): { tipo: 'recusado', motivo } | { tipo: 'lido', linhas: LinhaCsv[] }` (o arquivo recusado já sai com o motivo do ARVORE-15; cada linha leva o número dela no arquivo) - `papaparse`, BOM removido, `U+FFFD` no texto = não é UTF-8 (ARVORE-15).
  - `analisarCsvArvore(linhas, existentes): AnaliseArvore` - valida cada linha (ARVORE-12/13, e ARVORE-30 contra o nível de `existentes`), deduz pais (ARVORE-10/11), recusa em cascata (ARVORE-14), aplica padrões 95/10/20 (ARVORE-06), calcula `ordem_edital` (ARVORE-05) e compara com `existentes` (novos, alterados, iguais, ausentes - ARVORE-02/08/09). `existentes` resolve `pai_codigo` que não está no arquivo.
  - `validarLinhas(linhas, existentes)` em `validar-linhas.ts` (decidido na S2): um motivo por linha, o primeiro encontrado; o código repetido vale na primeira vez ("Código repetido no arquivo (linha N)"); o pai é conferido na ordem dos níveis, então o pai já está decidido quando o filho é lido e a cascata alcança os netos. Além da lista do ARVORE-12, a linha é recusada quando o banco recusaria a gravação: `ordem`, `min_respostas` e `janela` que não são inteiros, `codigo_edital_literal` acima de 120 caracteres (`varchar(120)`) e faixa fora de A–D numa frente ou item (`char(1)`). Subtópico sem `pai_codigo` recebe "Pai não informado", como o item sem pai dedutível.
  - `ROTULOS_FAIXA` `{A:'Muito Alta', B:'Alta', C:'Média', D:'Complementar'}` (ARVORE-19).
  - `pacotesDe<T>(itens, 500)`.
- **Reuses**: nada; `core/arvore` não existe ainda (padrão de `backend.md`).

### Consultas (`packages/db/src/consultas/`)

- `arvore.ts`: `listarAssuntosDoConcurso(concursoId)` (código, pai, todos os campos comparados), `contarArvore(concursoId)` (por nível, ARVORE-01), `gravarAssuntosEmPacote(tx, concursoId, pacote, idsPorCodigo)` (insert/update só das linhas novas e alteradas; `updated_at = now()` só nelas), `atualizarAtlas()` (`REFRESH MATERIALIZED VIEW CONCURRENTLY vw_atlas`, ou sem `CONCURRENTLY` quando `pg_matviews.ispopulated` é falso).
- `importacoes.ts`: `criarImportacao(dados)` (insert + auditoria `iniciada` numa transação; violação do índice único parcial vira `null`), `lerImportacao(id)`, `ultimaImportacao(concursoId, tipo)`, `registrarAvancoImportacao(id, pacotesProcessados)` (fora da transação do job), `iniciarProcessamento(id, pacotesTotal)` (fora da transação: grava `pacotes_total` e zera `pacotes_processados`, em cada tentativa), `concluirImportacao(tx, id, contagens, recusadas)` (status, contagens, `finalizado_em`, auditoria `concluida`; `conteudo` fica, ARVORE-29), `marcarImportacaoFalhou(id)` (status, `finalizado_em`, auditoria `falhou`; só se ainda `em_andamento`; `conteudo` fica), `gravarImportacaoArvore(id, analise, aoAvancar)` (a transação interativa do job, `timeout` 10 min, níveis 1→2→3 em pacotes de 500).
- **Conta dos pacotes (ARVORE-25):** só as linhas novas e alteradas são escritas; `pacotesTotal` = soma, por nível, de `ceil(linhas novas e alteradas do nível / 500)` (o CSV real numa base vazia: 1 + 1 + 1 = 3). Sem nada a escrever, `pacotesTotal` = 0 e a tela mostra a importação direto como concluída.

### Serviços (`apps/web/servidor/assuntos/`)

- `previa-importacao-arvore.ts`: `previaImportacaoArvore({concursoId, conteudo})` → contrato da prévia; nunca escreve (ARVORE-03).
- `iniciar-importacao-arvore.ts`: valida o arquivo inteiro (ARVORE-15, `ErroDominio('entrada_invalida')` com o motivo), `criarImportacao`; `null` → `ErroDominio('importacao_em_andamento')` (409, mensagem de ARVORE-27); depois `enviarJob('assuntos.importar', {importacaoId})`; se o envio falhar, `marcarImportacaoFalhou` e erro geral.
- `ultima-importacao-arvore.ts` e `painel-arvore.ts` (concursos, totais e última importação para a página).

### Fila no web (`packages/integracoes/src/fila/enviar-job.ts`)

- `enviarJob(databaseUrl, fila, dados)`: `PgBoss` único, só de envio, iniciado na primeira chamada; a URL vem do `AmbienteWeb` lido pela rota, como o cliente de e-mail recebe a configuração. Nome da fila em `@kofi/core` (`FILA_IMPORTAR_ASSUNTOS`), lido pelo web e pelo worker.

### Job (`apps/worker/src/jobs/assuntos-importar.ts`)

- Lê a importação; se já `concluida` (retentativa depois do commit), só `atualizarAtlas`; se `falhou`, não faz nada. Senão: `lerCsvArvore` + `listarAssuntosDoConcurso` + `analisarCsvArvore` (ARVORE-28), `iniciarProcessamento`, `gravarImportacaoArvore` (registra avanço a cada pacote), `atualizarAtlas`. `aoEsgotar` → `marcarImportacaoFalhou`. `retryLimit` 2, `retryDelay` 30 s com backoff, `expireInSeconds` 900 (15 min por tentativa).

### Rotas (`apps/web/app/api/v1/admin/assuntos/importacoes/`)

- `previa/route.ts` POST, `route.ts` POST (200, como as demais rotas de `rotaAdmin`), `ultima/route.ts` GET - todas `rotaAdmin` com `limiteCorpoBytes` nas duas POST.

### Tela (`apps/web/app/admin/(painel)/assuntos/`)

- `page.tsx` (Server Component): guarda, concurso pela URL (`?concurso=`, padrão CACD), totais, última importação.
- `importador-arvore.tsx` (Client): escolha do concurso, arquivo, "Ver prévia", painel da prévia, "Confirmar importação", acompanhamento.
- Componentes novos do catálogo em `packages/ui`: `CampoSelecao` (escolha do concurso), `CampoArquivo` (não está no catálogo: input de arquivo com rótulo, `.csv`, nome e tamanho do escolhido) e `BarraProgresso` (pacotes processados/total, ARVORE-25). `CampoArquivo` entra no catálogo de `front-componentes-e-layout.md`.

---

## Data Models

Migration `4_importacao_arvore` (rodada no `kofi_test` e na `kofi`):

```sql
DROP MATERIALIZED VIEW vw_atlas;                                       -- a view lê assuntos.nome; o ALTER abaixo seria recusado com ela de pé
ALTER TABLE assuntos ALTER COLUMN nome TYPE varchar(1000);             -- ARVORE-17
ALTER TABLE assuntos ADD CONSTRAINT assuntos_subtopico_com_faixa_check
  CHECK (nivel_arvore <> 3 OR faixa_incidencia_ref IS NOT NULL);       -- N2 no banco; o CHECK de 0_init aceita NULL
ALTER TABLE importacoes
  ADD COLUMN conteudo text,                                            -- o CSV confirmado, guardado para auditoria (ARVORE-29)
  ADD COLUMN pacotes_total integer NOT NULL DEFAULT 0,
  ADD COLUMN pacotes_processados integer NOT NULL DEFAULT 0,
  ADD COLUMN linhas_mantidas integer NOT NULL DEFAULT 0,
  ADD CONSTRAINT importacoes_status_check CHECK (status IN ('pendente','em_andamento','concluida','falhou'));
CREATE UNIQUE INDEX uq_importacoes_uma_em_andamento
  ON importacoes (concurso_id, tipo_ativo) WHERE status = 'em_andamento'; -- ARVORE-20/27
CREATE MATERIALIZED VIEW vw_atlas AS ... WITH NO DATA;                 -- mesmas colunas de 0_init; faixa_incidencia = faixa_incidencia_ref (AD-014)
CREATE UNIQUE INDEX uq_vw_atlas_assunto_id ON vw_atlas (assunto_id);
CREATE INDEX idx_vw_atlas_concurso_faixa ON vw_atlas (concurso_id, faixa_incidencia);
```

O teste BASE-12 (`ajustes.integration.test.ts:44`) continua valendo: a view existe depois da migration.

`tipo_ativo = 'assuntos'`. `linhas_inseridas`, `linhas_atualizadas`, `linhas_mantidas`, `linhas_erro` e `log_erros_json` guardam o resultado (ARVORE-04/07). O default `'pendente'` da coluna fica, sem uso nesta feature.

---

## Error Handling

- Ordem na confirmação: arquivo inteiro (ARVORE-15) → insert da importação (índice único) → envio do job. Nada é enfileirado sem a linha, e a linha não fica `em_andamento` sem job.
- No job, `concluirImportacao` roda dentro da transação dos assuntos: o commit grava tudo ou nada (ARVORE-16). O avanço (`pacotes_processados`) é gravado fora dela e pode mostrar pacotes de uma tentativa que voltou atrás; na nova tentativa ele recomeça do zero.
- `atualizarAtlas` roda depois do commit; se falhar, a retentativa encontra `concluida` e só refaz o `REFRESH`.
- **Importação presa em `em_andamento`** (worker derrubado no meio da última tentativa, web caído entre o insert e o envio, `marcarImportacaoFalhou` que também falhou): antes do insert, `criarImportacao` marca como `falhou`, com auditoria `falhou`, a importação `em_andamento` do mesmo concurso e tipo criada há mais de 1 hora (3 tentativas × 15 min + atrasos < 1 h), na mesma transação do insert. Assim a trava do índice único nunca dura mais que 1 hora. Um job que acorde depois disso encontra `falhou` e não grava.
- **Duas execuções do mesmo job** (entrega repetida do pg-boss): `gravarImportacaoArvore` abre a transação com `pg_advisory_xact_lock(hashtext(id))` e relê o status. A segunda espera a primeira, encontra `concluida` e não grava nada (ARVORE-20). A trava é consultiva, não `FOR UPDATE` na linha, porque o avanço (`registrarAvancoImportacao`) atualiza a mesma linha por outra conexão durante a transação.
- **Confirmação com outra em andamento**: `criarImportacao` devolve `null` (o `INSERT ... ON CONFLICT ... DO NOTHING` contra o índice parcial decide, também entre duas simultâneas), e o serviço lança `ErroDominio('importacao_em_andamento')`, 409 (ARVORE-20, ARVORE-27).
- **Job que não sai**: se `enviarJob` lança, o serviço chama `marcarImportacaoFalhou` e relança; a rota responde 500 `erro_interno` e a próxima confirmação não fica travada (ARVORE-16).
- **Tentativas esgotadas**: `registrarJob` ganhou `aoEsgotar(dados)`, chamado na última tentativa antes de relançar; o job de importação passa `marcarImportacaoFalhou` (ARVORE-16). As auditorias `iniciada`, `concluida` e `falhou` saem na mesma transação da mudança de status, em nome do Admin que confirmou (ARVORE-23).
- **Acompanhamento na tela**: a página entrega a última importação como `initialData`; o cliente relê `GET /api/v1/admin/assuntos/importacoes/ultima` a cada 2 s só enquanto está `em_andamento`, e chama `router.refresh()` quando ela sai desse status, para os totais da árvore (ARVORE-25, ARVORE-26). A confirmação invalida a consulta.

---

## Must never

| # | Mechanism |
| --- | --- |
| N1 | `gravarAssuntosEmPacote` só faz insert e update das linhas do arquivo; nenhuma consulta da feature tem `DELETE` nem escreve `ativo` fora do valor que já está no banco (ARVORE-08 testa um ausente intacto). |
| N2 | `analisarCsvArvore` recusa nível 3 sem `A`–`D` antes de qualquer gravação, e o banco recusa também: o CHECK de `0_init` limita a letra, e o novo `assuntos_subtopico_com_faixa_check` proíbe nível 3 com faixa nula. |
| N3 | `previaImportacaoArvore` só chama consultas de leitura; o teste de ARVORE-03 conta as linhas de `assuntos`, `importacoes` e `auditoria` antes e depois. |
| N4 | `rotaAdmin` nas três rotas e `acessoDaArea('admin')` na página. |
| N5 | Upsert por `uq_assuntos_concurso_codigo`, linhas iguais não são escritas, e o índice único parcial `uq_importacoes_uma_em_andamento` deixa só uma importação `em_andamento` por concurso. |

---

## Risks & Concerns

| Concern | Location (file:line) | Impact | Mitigation |
| --- | --- | --- | --- |
| Corpo de 25 MB em JSON | `apps/web/servidor/rotas/rota.ts:12` | Limite global de 1 MB recusaria o arquivo | Opção `limiteCorpoBytes` por rota; as demais rotas seguem com 1 MB. |
| Transação interativa longa | `gravarImportacaoArvore` | O padrão do Prisma é 5 s; uma árvore grande passaria | `timeout` de 10 min na transação do job; o CSV real tem 654 linhas. |
| Detecção de UTF-8 | `lerCsvArvore` | `request.text()` troca bytes inválidos por `U+FFFD`, sem erro | `U+FFFD` no texto recusa o arquivo (ARVORE-15); um CSV legítimo não traz esse caractere. |
| Web sem pg-boss hoje | `apps/web/package.json` | Envio de job é peça nova no web | Cliente único só de envio em `packages/integracoes`; teste de integração envia para a fila do `kofi_test`. |
| Fila ainda não criada quando o worker nunca subiu | pg-boss `send` | O envio falha | O serviço marca a importação como `falhou` e mostra o erro geral. |
| `REFRESH CONCURRENTLY` em view nunca populada | `vw_atlas` (`WITH NO DATA`) | O Postgres recusa | `atualizarAtlas` usa o `REFRESH` simples quando `ispopulated` é falso. |

---

## Tech Decisions

| Decision | Choice | Rationale |
| --- | --- | --- |
| Arquivo da importação | Texto em `importacoes.conteudo`, guardado para sempre (ARVORE-29) | Sem storage externo; o CSV não tem dado pessoal; o dono pediu o arquivo para auditoria. |
| Avanço visível sem commit | `pacotes_processados` gravado por outra conexão | O dono quer ver cada pacote e também tudo-ou-nada (Q12, Q13). |
| Nova dependência `papaparse` em `core` | Já prevista em `bibliotecas.md` | Parser de CSV com aspas e campos longos. |
| `pg-boss` no `packages/integracoes` | Cliente só de envio | Mesma versão do worker (12.43.0). |
