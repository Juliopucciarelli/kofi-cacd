# req-017b-arvore-edicao-admin Design

**Spec**: `.specs/features/req-017b-arvore-edicao-admin/spec.md`
**Status**: Draft
**Reviewed**: review.md

---

## Architecture Overview

Três telas do Admin ganham ação em massa, e todas seguem o mesmo caminho: a página do servidor lê os dados por um serviço, inclusive o Raio X plano do concurso (`listarArvore`, chamada pelo painel de cada página); a seleção vive no navegador e vale só para a página visível (Q6); cada ação é um `POST` pelo `rotaAdmin` com até 50 ids; a consulta do `db` faz tudo numa transação só, com as linhas travadas, decide item a item (faz o que pode, Q8), grava a auditoria de cada item mudado (Q12) e devolve o resumo com os recusados.

- `/admin/raiox` ganha as colunas Frentes, Itens e Subtópicos (Q5) e "Excluir selecionados".
- `/admin/questoes` ganha a lista com filtros na URL (como Conteúdos), a seleção, "Mover" e "Excluir".
- `/admin/conteudos` ganha a seleção, "Mover" e "Excluir" na lista que já existe.
- O modal "Mover para outro subtópico" é um só, usado por Questões e Conteúdos, e lê o Raio X do concurso que a página já carregou.

```mermaid
sequenceDiagram
  participant T as Tela (lista ou colunas)
  participant R as POST /api/v1/admin/<area>/<acao>
  participant S as servidor/<area>/em-massa.ts
  participant D as db/consultas/<area>.ts
  T->>T: marca até 50 linhas da página
  T->>R: { concursoId, ids, subtopicoId? }
  R->>S: rotaAdmin: 401/403, contrato (400)
  S->>D: excluir... / mover... (transação)
  D->>D: destino é subtópico do concurso? senão entrada_invalida
  D->>D: SELECT ... FOR UPDATE nos itens, em ordem de id
  D->>D: por item: não achou / em uso / colide → recusado; senão grava + auditoria
  D-->>S: { contagens, recusados }
  S->>S: (Raio X) atualizarAtlas() depois do commit
  S-->>T: resumo → Aviso na página e router.refresh()
```

---

## Code Reuse Analysis

### Existing Components to Leverage

| Component | Location | How to Use |
| --- | --- | --- |
| `rotaAdmin` | `apps/web/servidor/rotas/rota.ts` | As 5 rotas `POST` e o `GET` da lista de questões (ARVORE-53, ARVORE-55) |
| `registrarAuditoria` | `packages/db/src/consultas/auditoria.ts` | Uma linha por item mudado, na mesma transação (ARVORE-39, ARVORE-48, ARVORE-52); `entidade` ganha `'assuntos'` |
| `rotuloDaAcao` | `packages/core/src/auditoria/acoes.ts` | Ganha `assuntos.excluido`, `questoes.apagada`, `questoes.desativada`, `questoes.movida`, `conteudos.movido`; `conteudos.excluido` já existe |
| `alvoDe` | `apps/web/servidor/admins/listar-auditoria.ts:25` | Já mostra o `codigo` do `antes`/`depois`; todo retrato desta feature grava `codigo` |
| `atualizarAtlas` | `packages/db/src/consultas/raiox.ts:69` | Depois de excluir nós (ARVORE-38) |
| `listarFrentes`, `trechoSemAcento` | `packages/db/src/consultas/conteudos.ts:45`, `:86` | `trechoSemAcento` sai para `consultas/busca.ts` e passa a servir as duas listas; `listarFrentes` alimenta o filtro "Frente" das questões |
| `listarApostilas`, `ListaApostilas`, `parametros-lista.ts` | `packages/db/src/consultas/conteudos.ts:55`, `apps/web/app/admin/(painel)/conteudos/` | O padrão da lista de questões: filtros na URL com `nuqs`, servidor filtra, ordena e conta |
| `excluirApostila` e `travarApostila` | `packages/db/src/consultas/conteudos.ts:177`, `:234` | A regra de CONTEUDO-20 (lida não sai) vira um passo por item reaproveitado pela exclusão em massa |
| `codigoDaApostila` | `packages/core/src/conteudos/apostilas.ts:38` | O código novo da apostila movida (ARVORE-51) |
| `TabelaDados`, `ModalConfirmacao`, `Modal`, `CampoSelecao`, `Formulario`, `Aviso`, `EstadoVazio`, `BarraBusca`, `BarraFiltros`, `Paginacao`, `Selo` | `packages/ui` | As telas; `TabelaDados` ganha a seleção (abaixo) |
| `abrirPaginaDeImportacao`, `escolherConcurso`, `PaginaComImportacao` | `apps/web/app/admin/(painel)/_importacao/`, `apps/web/servidor/importacao/concursos.ts` | As páginas de Raio X e Questões continuam com o "Importar" e os totais; a lista e as colunas entram abaixo |

### Integration Points

| System | Integration Method |
| --- | --- |
| `assuntos` e as 11 tabelas que apontam para ele | A exclusão confere todas antes de apagar; um teste confere a lista contra o `pg_constraint` |
| `questoes` e as tabelas que apontam para ela | Idem para "em uso" (Q9) |
| `questao_assuntos`, `conteudo_assuntos` | O movimento troca os vínculos; nada mais muda |
| `vw_atlas` | Recalculada depois de excluir nós |

---

## Components

### Contratos (packages/contracts)

- `contracts/em-massa.ts`:
  - `AcaoEmMassaReq = { concursoId: uuid, ids: uuid[] (1 a 50, sem repetidos) }` (ARVORE-53).
  - `MoverReq = AcaoEmMassaReq & { subtopicoId: uuid }`.
  - `MOTIVOS_RECUSA = ['nao_encontrado', 'tem_filhos', 'tem_questoes_ou_apostilas', 'tem_dados', 'ja_lida', 'colide_no_destino']`.
  - `Recusado = { id, codigo: string | null, motivo }`.
  - `ExclusaoRaioXRes = { excluidos, recusados }`, `ExclusaoQuestoesRes = { apagadas, desativadas, recusados }`, `ExclusaoApostilasRes = { excluidas, recusados }`, `MovimentoRes = { movidas, recusados }`.
- `contracts/raiox.ts`: `NoDoRaioX = { id, paiId: uuid | null, codigo, nome, nivel: 1|2|3, questoes, apostilas }`, lista plana na ordem do Raio X (front-graficos-e-arvores.md §1: dados planos).
- `contracts/questoes.ts`: `ListaQuestoesReq = { concursoId, pagina?, q? (2 a 100), frente?: uuid, tipo?: tipo_questao, situacao?: 'ativa' | 'inativa' }`; `ListaQuestoesRes = { linhas: { id, codigo, tipo, subtopico: codigo | null, ano: number | null, ativa }[], total, pagina, totalPaginas }`. Sem enunciado, gabarito, comentário ou campo de discursiva (RN-038).

### Textos (packages/ui)

- `mensagens/catalogo.ts`: `MOTIVOS_RECUSA_EM_MASSA` com os textos de ARVORE-37, ARVORE-50, ARVORE-51 e ARVORE-54, por motivo; um teste de tipo garante uma chave por motivo do contrato.

### Consultas (packages/db)

- `consultas/busca.ts`: `trechoSemAcento` (sai de `conteudos.ts`, sem mudar).
- `consultas/raiox.ts`:
  - `listarArvore(concursoId): Promise<NoDoRaioX[]>` - um SQL com `count` de `questao_assuntos` e `conteudo_assuntos` por nó (ARVORE-32, ARVORE-33).
  - `excluirAssuntos(pedido, ator): Promise<ExclusaoRaioXRes>` - transação: `SELECT ... FROM assuntos WHERE concurso_id = $1 AND id = ANY($2) ORDER BY id FOR UPDATE`; o id que não volta é `nao_encontrado` (ARVORE-54). Os achados são processados do nível 3 para o 1; para cada um, na ordem: tem filho (`assuntos.pai_id`) → `tem_filhos`; tem `questao_assuntos` ou `conteudo_assuntos` → `tem_questoes_ou_apostilas`; tem linha em qualquer outra tabela de `REFERENCIAS_DE_ASSUNTO` → `tem_dados` (ARVORE-37); senão `DELETE` e auditoria `assuntos.excluido` com `{ codigo, nome, nivel }` (ARVORE-39). Um pai cujos filhos marcados foram excluídos antes, na mesma ação, já não tem filho quando chega a vez dele.
  - `REFERENCIAS_DE_ASSUNTO` - a lista das tabelas e colunas que apontam para `assuntos` (`alerta_vinculos`, `atualidades_assuntos`, `base_conhecimento`, `base_conhecimento_eventos`, `caderno_erros`, `caderno_notas`, `edital_assuntos`, `flashcards_cartoes`, `tarefas`), exportada para o teste de cobertura.
- `consultas/questoes.ts`:
  - `listarQuestoes(filtros)` - o mesmo molde de `listarApostilas`: código ou trecho do enunciado (`trechoSemAcento`), frente pelo subtópico principal, tipo, situação; `ORDER BY codigo`, 50 por página, e o total (ARVORE-40).
  - `excluirQuestoes(pedido, ator): Promise<ExclusaoQuestoesRes>` - transação: `SELECT ... FOR UPDATE` nas questões do concurso, em ordem de id. Para cada uma, em uso (Q9) é um `EXISTS` em `REFERENCIAS_DE_QUESTAO` (`respostas`, `respostas_simulado`, `simulado_itens`, `caderno_erros`, `reportes_erro`, `discursivas_submissoes`, `alerta_vinculos`, `tarefa_questoes`). Em uso → `UPDATE ativo = false` e auditoria `questoes.desativada` (a já inativa passa pelo mesmo caminho: conta como desativada e ganha a sua linha); sem uso → `DELETE` (o `questao_assuntos` sai pelo `CASCADE`) e auditoria `questoes.apagada`. Retrato: `{ codigo, subtopicos: [códigos], ativa }` (ARVORE-44, ARVORE-45, ARVORE-48).
  - `moverQuestoes(pedido, ator): Promise<MovimentoRes>` - transação: confere o destino (`assuntos` nível 3 do concurso; senão `ErroDominio('entrada_invalida')` antes de travar, ARVORE-47); trava as questões; para cada uma, `DELETE FROM questao_assuntos WHERE questao_id = $1` e `INSERT (questao_id, subtopicoId, principal = true)`; auditoria `questoes.movida` com os subtópicos antes e depois. Toda questão travada passa por esse caminho, inclusive a que já tem só o destino: cada "movida" do resumo tem a sua linha de auditoria (ARVORE-46, ARVORE-48).
  - `REFERENCIAS_DE_QUESTAO` exportada para o teste de cobertura.
- `consultas/conteudos.ts`:
  - `excluirNaTx(tx, id, antes, ator): Promise<'excluida' | 'ja_lida'>` - privada: confere `conclusoes_aula`; lida devolve `'ja_lida'` sem `throw` e sem escrita; senão `DELETE` e auditoria `conteudos.excluido` com o retrato `antes` dado. `excluirApostila` passa a chamá-la com `retratoDaApostila(atual)` e converte `'ja_lida'` em `ErroDominio('apostila_ja_lida')`, sem mudar o comportamento de CONTEUDO-20 nem de CONTEUDO-23; a exclusão em massa passa `{ codigo, subtopico }` (ARVORE-52).
  - O começo comum das ações em massa fica em `consultas/em-massa.ts`: `travarItens(tx, pedido, travar)` (trava das importações, itens travados, `nao_encontrado` dos que faltam) e `lerDestino(tx, concursoId, subtopicoId)` (ARVORE-47).
  - `excluirApostilas(pedido, ator): Promise<ExclusaoApostilasRes>` - transação: trava as apostilas do concurso em ordem de id; por item, `excluirNaTx`, e `'ja_lida'` vira o recusado `ja_lida` (ARVORE-50, ARVORE-52).
  - `moverApostilas(pedido, ator): Promise<MovimentoRes>` - transação: confere o destino como acima; trava as apostilas; por item, código novo = `codigoDaApostila(destino.codigo, trilha)`; já existe outra apostila do concurso com esse código → `colide_no_destino`; senão `UPDATE conteudos SET codigo` e troca de `conteudo_assuntos`, auditoria `conteudos.movido` com `{ codigo, subtopico }` antes e depois (ARVORE-51, ARVORE-52). Os itens rodam em sequência, então duas apostilas da mesma trilha movidas para o mesmo subtópico: a primeira passa, a segunda colide.

### Serviços (apps/web/servidor)

- `servidor/raiox/arvore.ts`: `excluirDoRaioX(pedido, ator)` → `excluirAssuntos` e, com `excluidos > 0`, `atualizarAtlas()` depois do commit e antes de responder (o `REFRESH ... CONCURRENTLY` não roda dentro de transação) (ARVORE-38). Uma falha do recálculo é capturada e vai para `logger.error` (`servidor/log`), e a rota devolve o resumo normalmente: os nós já saíram e já foram auditados, e a `vw_atlas` se acerta no próximo recálculo (a próxima importação do Raio X ou a próxima exclusão).
- `painelConteudos` (`conteudos/page.tsx`) e `painelQuestoes` (`questoes/page.tsx`) passam a devolver também `arvore: NoDoRaioX[]`, por `listarArvore`, como `painelRaioX`; as páginas repassam `arvore` a `ListaApostilas` e `ListaQuestoes`, que a entregam ao `modal-mover.tsx`. A página do Raio X lê a mesma lista para as colunas.
- `servidor/questoes/em-massa.ts`: `listarQuestoesDoAdmin`, `excluirQuestoesDoAdmin`, `moverQuestoesDoAdmin`.
- `servidor/conteudos/em-massa.ts`: `excluirApostilasDoAdmin`, `moverApostilasDoAdmin`.
- `Ator = { id, ip }`, como em `servidor/conteudos/apostilas.ts`.

### Rotas (apps/web/app/api/v1/admin)

| Rota | Entrada | Saída |
| --- | --- | --- |
| `GET questoes` | `ListaQuestoesReq` | `ListaQuestoesRes` |
| `POST questoes/exclusoes` | `AcaoEmMassaReq` | `ExclusaoQuestoesRes` |
| `POST questoes/movimentos` | `MoverReq` | `MovimentoRes` |
| `POST conteudos/exclusoes` | `AcaoEmMassaReq` | `ExclusaoApostilasRes` |
| `POST conteudos/movimentos` | `MoverReq` | `MovimentoRes` |
| `POST raiox/exclusoes` | `AcaoEmMassaReq` | `ExclusaoRaioXRes` |

### Componentes de tela

- `TabelaDados` (packages/ui) ganha `selecao?: { selecionados: ReadonlySet<string>; aoMudar(ids: Set<string>) }`: com ela, uma primeira coluna de caixas, a do cabeçalho marca ou desmarca todas as linhas recebidas (a página), com estado parcial (ARVORE-42, ARVORE-49). O catálogo de `front-componentes-e-layout.md` registra a prop.
- `app/admin/(painel)/_em-massa/` (compartilhado por Questões e Conteúdos):
  - `barra-em-massa.tsx` - "N selecionadas", "Mover", "Excluir".
  - `modal-mover.tsx` - "Mover para outro subtópico": `Formulario` com zod, três `CampoSelecao` em cascata ("Frente" → "Item" → "Subtópico"; trocar a frente limpa item e subtópico), alimentados pela lista de `NoDoRaioX`; "Mover" chama a rota e devolve o resumo (ARVORE-46, ARVORE-51).
  - `resumo-em-massa.tsx` - o `Aviso` da página com as contagens e a lista dos recusados (código e texto do motivo); a seleção zera e a página faz `router.refresh()`.
  - `useSelecaoDaPagina(chaveDaPagina)` - o `Set` dos ids marcados, zerado quando a página ou um filtro muda.
- `app/admin/(painel)/questoes/lista-questoes.tsx` - busca, filtros "Frente", "Tipo", "Situação", tabela com seleção, `Paginacao`, `EstadoVazio` "Nenhuma questão encontrada" (ARVORE-40, ARVORE-41); `parametros-lista.ts` próprio, no molde do de Conteúdos.
  - `acoes-em-massa.tsx` - `AcoesEmMassa`: o resumo, a barra, a confirmação da exclusão e o modal "Mover", ligados às rotas da lista; Questões e Conteúdos passam só a rota, a pergunta e as frases da exclusão.
- `app/admin/(painel)/conteudos/lista-apostilas.tsx` - com a prop `emMassa: { concursoId, arvore }` (a página sempre passa), ganha a seleção e `AcoesEmMassa`; o menu "Excluir" da linha fica como está (ARVORE-49).
- `app/admin/(painel)/raiox/colunas-raiox.tsx` - as três colunas, cada nó com caixa, código e nome (subtópico com os dois números); escolher uma frente ou um item é estado do navegador; "Excluir selecionados" com `ModalConfirmacao` (ARVORE-32 a ARVORE-36). Sem nós, a frase de ARVORE-34.

---

## Data Models

Nenhuma migration: as colunas e os vínculos já existem (`questoes.ativo`, `questao_assuntos.principal`, `conteudo_assuntos`, `assuntos.pai_id`).

---

## Error Handling

- Ordem: contrato no `rotaAdmin` (400) → destino do movimento (400, nada gravado) → trava → decisão por item (recusa não é erro) → escritas e auditoria. Um erro inesperado depois da trava desfaz a ação inteira (500), sem resumo parcial.
- Os itens são travados em ordem de id, numa só consulta, para duas ações simultâneas sobre os mesmos itens não se travarem uma à outra.
- Toda ação em massa abre a transação com a mesma trava consultiva das importações do concurso (`pg_advisory_xact_lock(hashtext('importacao:<concursoId>'))`, `consultas/importacoes.ts:245`): ação em massa e importação de Raio X ou de questões do mesmo concurso passam uma de cada vez, e a importação nunca lê um código→id que some no meio da gravação. A trava fica num helper em `consultas/travas.ts` (`travarImportacoesDoConcurso(tx, concursoId)`), que `gravarImportacao` também passa a chamar; fora de `importacoes.ts` porque ela já importa `raiox.ts`.
- A trava `FOR UPDATE` conflita com o `KEY SHARE` que um `INSERT` em `respostas` (ou qualquer tabela com chave estrangeira) toma na questão: uma resposta gravada durante a exclusão espera a exclusão terminar ou a exclusão espera a resposta, e a conferência de uso, feita depois da trava, vê a resposta já gravada. A mesma coisa vale para `assuntos`.

---

## Must never

| # | Mechanism |
| --- | --- |
| N1 | Nenhuma consulta desta feature escreve nas tabelas de aluno. A exclusão só apaga o que não está em uso: a conferência percorre `REFERENCIAS_DE_ASSUNTO` e `REFERENCIAS_DE_QUESTAO`, e um teste de integração lê no `pg_constraint` todas as chaves estrangeiras para `assuntos` e para `questoes` e falha se uma tabela nova não estiver na lista; outro conta as linhas das tabelas de ARVORE-56 antes e depois das cinco ações |
| N2 | O movimento confere o destino (nível 3, mesmo concurso) antes de qualquer escrita e troca os vínculos na mesma transação (apaga e insere); a exclusão de nó recusa o que tem questão ou apostila, então nenhum vínculo some pelo `CASCADE`. Teste de integração de ARVORE-47 e ARVORE-57 |
| N3 | Cada escrita de item vem com `registrarAuditoria` na mesma transação, na mesma função; não há outro caminho de escrita em massa. Testes de ARVORE-39, ARVORE-48, ARVORE-52 conferem uma linha por item |
| N4 | Toda rota passa pelo `rotaAdmin`, e as páginas pelo layout do Admin. Teste de ARVORE-55 com as duas sessões nas 6 rotas |

---

## Risks & Concerns

| Concern | Location (file:line) | Impact | Mitigation |
| --- | --- | --- | --- |
| `ON DELETE CASCADE` de `assuntos` e `questoes` para tabelas de aluno | `packages/db/prisma/schema.prisma:237`, `:270`, `:272`, `:291` | Um `DELETE` sem conferência apaga progresso e caderno | Conferência em todas as referências e o teste de cobertura contra o `pg_constraint` (N1) |
| `simulado_itens`, `respostas` e `discursivas_submissoes` não têm `CASCADE` | `schema.prisma:491`, `:918`, `:993` | Um `DELETE` de questão em uso daria erro de chave estrangeira (500) | A conferência de uso desativa antes; a chave estrangeira fica como última barreira |
| `front-graficos-e-arvores.md` manda a árvore do Admin (REQ-017) usar `ArvoreAssuntos` em `modo="edicao"` | `.agents/skills/kofi-cacd/references/front-graficos-e-arvores.md:17` | As colunas contrariam o documento | Q5 escolheu colunas; a linha do documento passa a dizer que a `017b` usa colunas e que o `modo="edicao"` (arrastar) fica para a `017c` |
| Busca por trecho do enunciado em ~16 mil questões sem índice de texto | `consultas/conteudos.ts:45` (o mesmo `ILIKE`) | Busca mais lenta que a de apostilas | 16 mil linhas cabem num `ILIKE` em memória; se a busca passar de 1 s, um índice `pg_trgm` entra num `chore` |
| Questão desativada ainda aparece para o aluno | telas do aluno ainda não existem | — | Out of Scope; as features do aluno filtram `ativo` |

---

## Tech Decisions

| Decision | Choice | Rationale |
| --- | --- | --- |
| Uma rota por ação (`exclusoes`, `movimentos`) em vez de uma com `acao` no corpo | Rotas separadas | Contrato e saída diferentes por ação; o `rotaAdmin` valida cada uma sem união discriminada |
| Uma transação por ação, com recusa por item | Transação única, até 50 itens | Faz o que pode (Q8) sem deixar meia ação gravada quando algo inesperado falha |
| Ordem da exclusão de nós | Do nível 3 para o 1 | Marcar um item e os subtópicos dele exclui os dois numa ação, e ARVORE-37 é conferido no momento de cada exclusão |
| Resumo na página | `Aviso` fixo, não toast | A lista de recusados pode ter até 50 linhas e precisa ficar lida |
| Lista de questões também como `GET` | Rota além da página | Prova ARVORE-55 sem passar pela página, como a `023a` |
