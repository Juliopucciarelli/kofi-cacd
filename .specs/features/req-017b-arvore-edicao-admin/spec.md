# req-017b-arvore-edicao-admin Specification

**Approved**: 2026-12-28 - user: "Aprovo a spec e as tasks, pode seguir" (à pergunta "Você aprova a spec com Q13 e Q14, e as tasks S1 a S6 com os commits locais (um de docs e um por slice, sem push)?"; aprovação anterior, antes de Q13 e Q14: "Aprovo, uma linha por item afetado")

## Problem Statement

No Admin, o Raio X e as Questões só têm os totais e o "Importar", e Conteúdos só exclui uma apostila por vez. O Admin não vê a árvore do Raio X, não acha uma questão pela tela e não tem como corrigir em lote uma questão ou apostila ligada ao subtópico errado, nem limpar nós do Raio X que sobraram. Corrigir isso hoje exige mexer direto na base.

## Goals

- [ ] O Admin vê o Raio X de um concurso em colunas, frente, item e subtópico, e exclui em massa os nós que não estão em uso.
- [ ] O Admin acha questões por filtro e exclui ou move para outro subtópico até 50 de uma vez; o mesmo para apostilas.
- [ ] Nenhuma ação em massa apaga dado de aluno, deixa questão ou apostila sem subtópico ou fica sem auditoria.

## Out of Scope

| Feature | Reason |
| --- | --- |
| CRUD de cada nó do Raio X, arrastar e soltar e exportação CSV (REQ-017) | Q1: vão para a `017c`, logo depois desta |
| Edição em massa de nós do Raio X | Q0: "No raio X, permitir somente exclusão em massa."; AD-020 |
| Editar enunciado, gabarito ou outros campos de uma questão; anular; retificar gabarito; triar reportes | São da `018b`; Q0: o editar em massa só mexe na relação com o Raio X |
| Reativar uma questão desativada | Não pedido; fica para a `018b` (gestão de questões) |
| Esconder do aluno a questão desativada | As telas do aluno que listam questões (`005`, `006`, `008`, `009`) ainda não existem; cada uma filtra `ativo` |
| "Selecionar todas as N do filtro" | Q6: a seleção vale só para a página visível |
| Criar questão pela tela | As questões entram pela importação (`018a`) |
| Tratar a questão apagada que está numa sessão de treino livre | Q13: não conta como uso; a tela de treino (`005`) ignora os ids que não existem mais |
| Preservar na reimportação do CSV a desativação ou o movimento em massa | Q14: o CSV prevalece; a importação (`018a`) fica como está |

---

## Must never

| # | Must never | Criterion |
| --- | --- | --- |
| N1 | Excluir ou mover apagar ou alterar dado de aluno: progresso, respostas, caderno de erros, notas, flashcards, tarefas, correções de discursiva (Q7) | ARVORE-56 |
| N2 | Uma questão ou apostila ficar sem subtópico, ou ligada a uma frente ou item, ou a subtópico de outro concurso (Q7) | ARVORE-47, ARVORE-57 |
| N3 | Uma exclusão ou movimento em massa sem registro de quem fez, quando e o que mudou (Q7) | ARVORE-39, ARVORE-48, ARVORE-52 |
| N4 | Aluno ou visitante listar, excluir ou mover pelas rotas do Admin (Q7) | ARVORE-55 |

## External behavior

None - a feature só lê e grava no Postgres do próprio sistema.

## Assumptions & Open Questions

None - every decision is answered under `## Answers`.

**Open questions:** none - all resolved or logged above.

## Answers

- Q0 Pedido do dono, em 2026-12-28 (AD-020): "Ação em massa para exclusão e edição de Conteúdos, Questões. - Seguir regras de exclusão e edição já definidas - Editar deve abrir modal permitindo editar somente a relação com o Raio X. - No editar, permitir mover questões e conteúdos para um assunto diferente: Selecionar frente, item e depois subtópico. - Antes de excluir, perguntar se tem certeza. - Incluir ação na auditoria. - No raio X, permitir somente exclusão em massa. Visualização do Raio X em cadeia." (as quebras de linha viraram espaço) - criteria ARVORE-32 a ARVORE-57; Out of Scope (edição em massa do Raio X, outros campos da questão)
- Q1 Como dividir a feature: "Seu pedido na 017b (Recommended)" - a opção dizia: 017b com o Raio X em cadeia, a exclusão em massa no Raio X, a lista de Questões e as ações em massa (excluir e mover) em Conteúdos e Questões; a 017c, logo depois, com o CRUD de cada nó, arrastar e soltar e a exportação CSV - criteria ARVORE-32 a ARVORE-57; Out of Scope (CRUD de nó, arrastar, exportação)
- Q2 O que "excluir" faz com uma questão: "Apagar a não respondida" - a opção dizia: apaga de vez a questão que ninguém respondeu e desativa a já respondida - criteria ARVORE-44, ARVORE-45
- Q3 Mover questão com mais de um subtópico: "Troca todos pelo novo (Recommended)" - a opção dizia: a questão passa a ter só o subtópico escolhido, como principal - criterion ARVORE-46
- Q4 Excluir nó do Raio X: "Recusar nó em uso (Recommended)" - a opção dizia: só exclui o nó que não tem filhos, questões, apostilas nem dado de aluno; os demais são recusados, com o motivo - criteria ARVORE-36, ARVORE-37
- Q5 Visualização em cadeia: "Colunas lado a lado" - a opção dizia: três colunas; escolher a frente mostra os itens; escolher o item mostra os subtópicos - criteria ARVORE-32, ARVORE-33, ARVORE-34
- Q6 Alcance do "selecionar todos": "Só a página visível (Recommended)" - a opção dizia: a caixa do cabeçalho marca as linhas da página; a ação vale só para as marcadas - criteria ARVORE-42, ARVORE-49, ARVORE-53; Out of Scope (todas do filtro)
- Q7 O que nunca pode acontecer: "Apagar dado de aluno, Ficar sem subtópico, Ação sem auditoria, Não Admin executar" - criteria ARVORE-56, ARVORE-47, ARVORE-57, ARVORE-39, ARVORE-48, ARVORE-52, ARVORE-55 (Must never N1 a N4)
- Q8 Linhas recusadas numa ação em massa: "Faz o que pode (Recommended)" - a opção dizia: executa as linhas permitidas e mostra o resumo, com a lista das recusadas - criteria ARVORE-36, ARVORE-44, ARVORE-50, ARVORE-51, ARVORE-54
- Q9 O que conta como questão em uso: "Qualquer uso (Recommended)" - a opção dizia: respondida no treino ou em simulado, parte de um simulado montado, no caderno de erros de algum aluno, com reporte, correção de discursiva, alerta ou tarefa do cronograma; qualquer um desses desativa, nenhum apaga - criterion ARVORE-44
- Q10 Mover apostila: "Troca o código (Recommended)" - a opção dizia: a apostila passa a ter o código do novo subtópico; se o destino já tem apostila daquela trilha, ela é recusada - criterion ARVORE-51
- Q11 Lista de Questões: "Igual a Conteúdos+ (Recommended)" - a opção dizia: filtros de busca por código ou trecho do enunciado, frente, tipo (C/E, ME, discursiva) e situação (ativa, inativa); colunas código, tipo, subtópico principal, ano e situação; 50 por página - criteria ARVORE-40, ARVORE-41
- Q12 Auditoria por item ou por ação (perguntada com a spec, recomendação: uma linha por item afetado): "uma linha por item afetado" - criteria ARVORE-39, ARVORE-48, ARVORE-52
- Q13 Questão numa sessão de treino livre (`sessoes_treino_livre.questoes_ids`, sem chave estrangeira) conta como em uso: "Não conta" - a opção dizia: apaga mesmo assim; a tela de treino (`005`), quando for construída, ignora os ids que não existem mais - criterion ARVORE-44; Out of Scope (treino livre)
- Q14 Reimportação do CSV de uma questão desativada, movida ou apagada em massa: "O CSV prevalece (Recommended)" - a opção dizia: a importação continua como está, o arquivo é a fonte editorial e a prévia já conta essas questões como alteradas ou novas; ação em massa e importação do mesmo concurso passam uma de cada vez - Implicit-requirement dimensions (Concurrency, State-transition integrity); Out of Scope (reimportação)
- Q15 Depois da execução, o usuário relatou "O Raio x não está listando os itens quando seleciono a frente"; à pergunta "Quando falhou, você clicou na caixa ou no nome?": "Na caixa" - a opção dizia: marcar a caixa também abre os itens da frente, e a linha inteira fica clicável, com a caixa só para marcar - criterion ARVORE-33

## User Stories

### P1: Raio X em colunas e exclusão em massa de nós ⭐ MVP

**User Story**: Como Admin, quero ver o Raio X do concurso em colunas e excluir de uma vez os nós que sobraram, sem tocar no que está em uso.

**Why P1**: É o pedido "Visualização do Raio X em cadeia" e "No raio X, permitir somente exclusão em massa" (Q0), e é onde o Admin escolhe o destino de um movimento.

**Acceptance Criteria**:

1. **ARVORE-32** WHEN o Admin abre `/admin/raiox` com um concurso escolhido THEN the system SHALL mostrar três colunas, "Frentes", "Itens" e "Subtópicos", e na coluna "Frentes" as frentes do concurso na ordem do Raio X, cada uma com código e nome.
2. **ARVORE-33** WHEN o Admin escolhe uma frente, pelo nome ou marcando a caixa dela, THEN the system SHALL mostrar na coluna "Itens" os itens dela, e WHEN escolhe um item, pelo nome ou pela caixa, na coluna "Subtópicos" os subtópicos dele, cada um com código, nome, o número de questões e o número de apostilas ligadas (Q15).
3. **ARVORE-34** WHERE o concurso escolhido não tem Raio X, the system SHALL mostrar "Nenhum Raio X neste concurso." no lugar das colunas.
4. **ARVORE-35** WHEN o Admin marca nós em qualquer coluna e usa "Excluir selecionados" THEN the system SHALL pedir confirmação com "Excluir os N itens selecionados do Raio X? Os que têm itens abaixo, questões, apostilas ou dados ligados não serão excluídos.", e "Cancelar" SHALL fechar a pergunta sem mudar nada.
5. **ARVORE-36** WHEN o Admin confirma a exclusão THEN the system SHALL excluir os nós marcados que não estão em uso e mostrar "N excluídos." e, quando houver, "N recusados." com o código e o motivo de cada recusado.
6. **ARVORE-37** IF um nó marcado tem nó abaixo dele THEN the system SHALL recusá-lo com "Tem itens abaixo."; IF tem questão ou apostila ligada, com "Tem questões ou apostilas."; IF tem qualquer outro registro ligado (progresso, caderno de erros, notas, tarefas, flashcards, atualidades, editais ou alertas), com "Tem dados ligados.".
7. **ARVORE-38** WHEN uma exclusão em massa exclui ao menos um nó THEN the system SHALL recalcular a `vw_atlas` antes de responder.
8. **ARVORE-39** WHEN um nó é excluído THEN the system SHALL gravar, na mesma transação, uma linha de auditoria com o Admin, a data e o nó antes (código, nome, nível), e `/admin/auditoria` SHALL mostrá-la como "Item do Raio X excluído".

**Independent Test**: Num concurso com o Raio X importado, abrir `/admin/raiox`, navegar CACD › frente › item, marcar um subtópico sem questões e um com questões, excluir e ver "1 excluídos." e "1 recusados." com "Tem questões ou apostilas.".

---

### P1: Lista de Questões, excluir e mover em massa ⭐ MVP

**User Story**: Como Admin, quero achar questões por filtro e excluir ou mover para outro subtópico várias de uma vez.

**Why P1**: Q0 pede ação em massa em Questões, e a tela não tem lista.

**Acceptance Criteria**:

1. **ARVORE-40** WHEN o Admin abre `/admin/questoes` com um concurso escolhido THEN the system SHALL mostrar a lista das questões do concurso, 50 por página em ordem de código, com as colunas código, tipo, subtópico principal, ano e situação ("Ativa" ou "Inativa"), e os filtros busca por código ou trecho do enunciado, frente, tipo e situação, aplicados no servidor.
2. **ARVORE-41** WHERE nenhuma questão atende aos filtros, the system SHALL mostrar "Nenhuma questão encontrada" no lugar da lista.
3. **ARVORE-42** WHEN o Admin marca a caixa de uma linha ou a do cabeçalho THEN the system SHALL marcar a linha ou todas as linhas da página visível, e mostrar "N selecionadas" com os botões "Mover" e "Excluir".
4. **ARVORE-43** WHEN o Admin usa "Excluir" com questões marcadas THEN the system SHALL pedir confirmação com "Excluir as N questões selecionadas? As que algum aluno já usou ficam inativas; as outras são apagadas.", e "Cancelar" SHALL fechar sem mudar nada.
5. **ARVORE-44** WHEN o Admin confirma a exclusão THEN the system SHALL apagar cada questão marcada sem uso e desativar cada uma em uso (respondida no treino ou em simulado, parte de um simulado montado, no caderno de erros, com reporte, com correção de discursiva, em alerta ou em tarefa do cronograma), e mostrar "N apagadas. N desativadas.".
6. **ARVORE-45** WHEN uma questão é desativada THEN the system SHALL mostrá-la na lista com a situação "Inativa" e manter os vínculos e tudo o que aponta para ela.
7. **ARVORE-46** WHEN o Admin usa "Mover", escolhe "Frente", depois "Item", depois "Subtópico" no modal "Mover para outro subtópico" e usa "Mover" THEN the system SHALL trocar todos os subtópicos de cada questão marcada pelo subtópico escolhido, como principal, e mostrar "N movidas.".
8. **ARVORE-47** IF o destino de um movimento não é um subtópico (nível 3) do concurso das questões ou apostilas THEN the system SHALL responder 400 (`entrada_invalida`) e não mover nada.
9. **ARVORE-48** WHEN uma questão é apagada, desativada ou movida THEN the system SHALL gravar, na mesma transação, uma linha de auditoria com o Admin, a data, o antes e o depois (código, subtópicos, situação), e `/admin/auditoria` SHALL mostrá-la como "Questão apagada", "Questão desativada" ou "Questão movida".

**Independent Test**: Filtrar a frente DI, marcar 3 questões, mover para outro subtópico e ver "3 movidas." e o subtópico novo na coluna; marcar uma questão nunca respondida e uma respondida, excluir e ver "1 apagadas. 1 desativadas." e a respondida como "Inativa".

---

### P1: Excluir e mover apostilas em massa ⭐ MVP

**User Story**: Como Admin, quero excluir ou mover para outro subtópico várias apostilas de uma vez, com as mesmas regras de uma.

**Why P1**: Q0 pede ação em massa em Conteúdos, seguindo as regras já definidas (CONTEUDO-20).

**Acceptance Criteria**:

1. **ARVORE-49** WHEN o Admin marca apostilas na lista de `/admin/conteudos`, pela caixa da linha ou a do cabeçalho (só a página visível), THEN the system SHALL mostrar "N selecionadas" com os botões "Mover" e "Excluir", e manter a exclusão de uma apostila pelo menu da linha como está.
2. **ARVORE-50** WHEN o Admin usa "Excluir", confirma "Excluir as N apostilas selecionadas? As já lidas por alunos não serão excluídas." THEN the system SHALL excluir as apostilas marcadas que nenhum aluno leu e recusar as lidas com "Já lida por alunos.", mostrando "N excluídas." e "N recusadas." com o código de cada recusada.
3. **ARVORE-51** WHEN o Admin move apostilas pelo modal "Mover para outro subtópico" THEN the system SHALL trocar o subtópico de cada apostila marcada pelo escolhido e o código para `<código do subtópico>-<TRILHA>`, recusar com "Já existe apostila desta trilha no subtópico." a que colide com uma do destino, e mostrar "N movidas." e "N recusadas." com o código de cada recusada.
4. **ARVORE-52** WHEN uma apostila é excluída ou movida THEN the system SHALL gravar, na mesma transação, uma linha de auditoria com o Admin, a data, o antes e o depois (código, subtópico), e `/admin/auditoria` SHALL mostrá-la como "Apostila excluída" ou "Apostila movida".

**Independent Test**: Marcar duas apostilas de DI-1.A, mover para HB-2.C, ver os códigos novos na lista; marcar uma lida e uma não lida, excluir e ver "1 excluídas." e "1 recusadas.".

---

### P1: Regras comuns das ações em massa ⭐ MVP

**User Story**: Como dono, quero que nenhuma ação em massa perca dado de aluno, deixe item sem subtópico ou saia do controle do Admin.

**Why P1**: São os quatro "nunca" de Q7.

**Acceptance Criteria**:

1. **ARVORE-53** IF um envio de ação em massa traz mais de 50 itens, nenhum item, ou um id que não é UUID THEN the system SHALL responder 400 (`entrada_invalida`) e não mudar nada.
2. **ARVORE-54** IF um item marcado não existe mais no concurso escolhido (excluído por outro Admin, ou de outro concurso) THEN the system SHALL recusá-lo com "Não encontrado." e seguir com os demais.
3. **ARVORE-55** IF quem chama a lista de questões ou qualquer ação em massa não tem sessão de Admin THEN the system SHALL responder 401 sem sessão e 403 com sessão de aluno, sem ler nem mudar nada.
4. **ARVORE-56** WHEN qualquer ação em massa termina THEN the system SHALL manter sem alteração as linhas de `respostas`, `respostas_simulado`, `caderno_erros`, `caderno_notas`, `base_conhecimento`, `base_conhecimento_eventos`, `discursivas_submissoes`, `tarefas`, `tarefa_questoes` e `flashcards_cartoes`.
5. **ARVORE-57** The system SHALL manter cada questão e cada apostila ligada a pelo menos um subtópico (nível 3) do próprio concurso depois de qualquer ação em massa.

**Independent Test**: Gravar respostas, caderno de erros e progresso de um aluno, rodar exclusão e movimento em massa nas questões e apostilas dele, e contar as linhas dessas tabelas antes e depois.

---

## Implicit-requirement dimensions

| Dimension | Coverage |
| --- | --- |
| Input validation & bounds | ARVORE-47, ARVORE-53 |
| Failure / partial-failure states | ARVORE-36, ARVORE-44, ARVORE-50, ARVORE-51, ARVORE-54 (faz o que pode, Q8) |
| Idempotency / retry / duplicate handling | ARVORE-54: repetir a ação recusa como "Não encontrado." o que já foi excluído |
| Auth boundaries & rate limits | ARVORE-55; o limite por minuto é o do `rotaAdmin` |
| Concurrency / ordering | ARVORE-54 (outro Admin excluiu antes); um aluno respondendo durante a exclusão fica no design (a questão é travada antes de decidir apagar ou desativar); ação em massa e importação do mesmo concurso passam uma de cada vez (Q14) |
| Data lifecycle / expiry | ARVORE-44, ARVORE-45 (desativar em vez de apagar o que está em uso), ARVORE-37 |
| Observability | ARVORE-39, ARVORE-48, ARVORE-52 |
| External-dependency failure | N/A because nenhuma feature externa é chamada |
| State-transition integrity | ARVORE-45: questão vai de ativa para inativa, nunca o contrário nesta feature; a reimportação do CSV regrava situação e subtópicos (Q14) |

## Differences from the source

| Source shows | Product shows | Confirmed |
| --- | --- | --- |
| PRD REQ-017: edição em massa da árvore | No Raio X, só exclusão em massa | y - AD-020 |

## Sources

- `docs/engenharia/PRD_Kofi_CACD_v2.1.md` - REQ-017 (árvore, edição em massa), REQ-018 (questões), REQ-019 (apostilas), NFR-012
- `docs/engenharia/roteiro-onda-1.md` - linha da `017b` e o escopo pedido pelo dono na seção 3
- `.specs/STATE.md` - AD-020
- `.specs/features/req-019a-importacao-apostilas/spec.md` - CONTEUDO-20 (apostila lida não é excluída)
- `.specs/features/req-018a-importacao-questoes/spec.md` - N2 (questão sem subtópico)
- `packages/db/prisma/schema.prisma` - os `ON DELETE CASCADE` de `assuntos` e `questoes` que fazem ARVORE-37, ARVORE-44 e ARVORE-56 necessários
