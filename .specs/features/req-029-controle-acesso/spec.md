# req-029-controle-acesso Specification

**Approved**: 2026-12-23 - user: "Aprovo", "Entrega as 2 e tranca o resto (Recomendado)" (lote de questões, ACESSO-42, da leitura a frio R2)

## Problem Statement

Cada conteúdo do aluno (apostila, questão, baralho, dossiê, Idiomas, discursiva, simulado) depende do plano e,
no Free, de uma cota de degustação. Se cada feature decidir isso por conta própria, a matriz da REQ-029 se
espalha em `if` de plano, e as cotas podem estourar sob concorrência ou vazar entre concursos. As features
`006`, `007b`, `033`, `034`, `035a`, `036b`, `009` e `010c` esperam uma regra única no servidor para chamar,
sem alterá-la (roteiro §4).

## Goals

- [ ] Uma função pura `podeAcessar` em `packages/core` decide todo acesso a conteúdo do aluno a partir das licenças ativas, do consumo Free e do recurso, com cobertura de linhas ≥ 80% (NFR-012).
- [ ] Um serviço no servidor carrega as licenças, conta e grava as cotas Free em `consumo_free` com lock e responde a recusa no formato único, com o motivo e o ponto do bloqueio, gravado em `eventos_produto`.
- [ ] As features de conteúdo chamam um único serviço antes de entregar o conteúdo, sem `if` de plano.

## Out of Scope

| Feature | Reason |
| --- | --- |
| Rotas e telas de conteúdo (apostila, questão, baralho, dossiê, Idiomas, discursiva, simulado) | Cada feature de conteúdo chama o serviço desta (`006`, `007b`, `033`, `034`, `035a`, `036b`, `009`, `010c`) |
| Modal de Destravamento e a oferta de Upgrade | `req-011a-modal-destravamento`. Aqui, só o 403 com o motivo e o ponto que o modal usa |
| Realização única dos simulados (RN-004, RN-012) | `req-009-simulado-dois-turnos`. Aqui, só quem pode abrir cada simulado |
| Tetos mensais de IA das contas pagas (300 e 40, RN-039) e custo das chamadas | `req-035a-idiomas-motor-ia` e `req-036b-discursivas-correcao-ia` |
| Mostrar ao aluno quanto resta de cada cota | Nenhuma tela da PRD pede o número; a primeira feature que mostrar cria a consulta |
| Compra, ativação, renovação e cancelamento de licenças | `011b`, `011c`, `012a`, `012b`, `012c`. Aqui, só a leitura de `assinaturas` e `simulados_avulsos_comprados` |
| Acesso do Admin a conteúdo de aluno | AD-002: o login de admin não abre rotas do aluno (`rotaAluno` recusa) |

---

## Must never

| # | Must never | Criterion |
| --- | --- | --- |
| N1 | Acesso além do plano: Free fora da cota abrir conteúdo pago; Iniciante abrir Simulado Avançado não gratuito ou corrigir discursiva além da degustação; avulso abrir outro módulo; licença pendente, cancelada, expirada ou de outro concurso liberar algo | ACESSO-06, ACESSO-17, ACESSO-20, ACESSO-26, ACESSO-34, ACESSO-41 |
| N2 | Cota estourada ou cruzada: pedidos ao mesmo tempo passarem do limite; a cota de um concurso valer em outro; cota gasta num acesso recusado ou por quem tem licença do módulo | ACESSO-20, ACESSO-22, ACESSO-33, ACESSO-36, ACESSO-37 |
| N3 | Questão `cacd_oficial` liberada para o Free, mesmo com cota sobrando, ou gastando a cota | ACESSO-25 |
| N4 | Item aberto dentro da cota ficar bloqueado depois, inclusive para quem pagou e voltou ao Free | ACESSO-21 |

## External behavior

None - a regra lê só o Postgres do próprio Kofi (`assinaturas`, `simulados_avulsos_comprados`, `consumo_free`, `configuracoes`) e grava em `consumo_free` e `eventos_produto`; nenhum serviço de terceiros é chamado.

## Assumptions & Open Questions

None - toda decisão em aberto foi perguntada e está em `## Answers`.

**Open questions:** none - all resolved or logged above.

## Answers

- Q1 Apostilas no Free: "As 8 primeiras abertas" - criteria ACESSO-19, ACESSO-23
- Q2 Cota de questões: "Ao mostrar o enunciado (Recomendado)" - criteria ACESSO-24
- Q3 Avulso de questões e Treino Livre: "Sim, libera o Treino Livre (Recomendado)" - criteria ACESSO-08
- Q4 Registro de ponto_bloqueio: "Em toda recusa do servidor (Recomendado)" - criteria ACESSO-39, ACESSO-40
- Q5 Trilhas nas apostilas do Free: "O que define uma trilha é a ordem dos simulados que liberados para cada nível. Ela não precisa ser uma entidade. Não precisa ter uma abordagem específica." - criteria ACESSO-23
- Q6 Flashcards no Free: "8 baralhos à escolha" - criteria ACESSO-27
- Q7 Atualidades no Free: "O marcado amostra_free (Recomendado)" - criteria ACESSO-28
- Q8 Discursivas no Free: "Qualquer uma (Recomendado)" - criteria ACESSO-32
- Q9 Apostila Iniciante e Avançada do mesmo subtópico: "2: cada arquivo conta (Recomendado)" - criteria ACESSO-23
- Q10 Must never: "Acesso além do plano, Cota estourada ou cruzada, cacd_oficial no Free, Perder o que já abriu" - criteria ACESSO-06, ACESSO-17, ACESSO-20, ACESSO-21, ACESSO-22, ACESSO-25, ACESSO-26, ACESSO-33, ACESSO-34, ACESSO-36, ACESSO-37 (Must never N1 a N4)
- Q11 Texto da recusa: ""Não está liberado no seu plano" (Recomendado)" - criteria ACESSO-38
- Q12 Compra unitária de simulado estornada: "Não, deixa de liberar (Recomendado)" - criteria ACESSO-41
- Q13 Lote de questões que passa da cota: "Entrega as 2 e tranca o resto (Recomendado)" - criteria ACESSO-42

## User Stories

### P1: Matriz dos planos ⭐ MVP

**User Story**: Como aluno, quero abrir tudo o que o meu plano inclui, e só isso, para usar o que paguei sem ver conteúdo de outro plano.

**Why P1**: É a regra de todas as rotas de conteúdo (REQ-029, Must).

**Acceptance Criteria**:

1. **ACESSO-01** O sistema SHALL liberar a todo aluno, Free incluído, o Raio-X do Edital, as 14 Bibliografias, o Mapa de Incidência, o Cronograma e seus recálculos, o Meu Caderno e o Caderno de Erros de treino, sem gastar cota (RN-002).
2. **ACESSO-02** O sistema SHALL liberar a todo aluno o simulado com `simulado_free = true` e o resultado completo dele, sem gastar cota (RN-004, RN-005).
3. **ACESSO-03** WHILE o aluno tem Passaporte Iniciante ou Avançado ativo no concurso, o sistema SHALL liberar todas as apostilas das duas trilhas, todas as questões (`cacd_oficial` incluídas), o Treino Livre, todos os baralhos de flashcards, todos os dossiês de Atualidades e as 4 frentes de Idiomas e Literatura (RN-029, RN-030).
4. **ACESSO-04** WHILE o aluno tem Passaporte Iniciante ou Avançado ativo, o sistema SHALL liberar todo simulado de nível `iniciante` (RN-031).
5. **ACESSO-05** WHILE o aluno tem Passaporte Avançado ativo, o sistema SHALL liberar todo simulado de nível `avancado` e a correção de Discursivas 2ª Fase.
6. **ACESSO-06** IF o aluno tem Passaporte Iniciante e nenhuma licença que cubra simulados avançados THEN o sistema SHALL recusar o simulado de nível `avancado` sem `simulado_free` com o motivo `plano`.
7. **ACESSO-07** WHILE o aluno tem `AVULSO_APOSTILAS` ativo, o sistema SHALL liberar todas as apostilas das duas trilhas.
8. **ACESSO-08** WHILE o aluno tem `AVULSO_QUESTOES` ativo, o sistema SHALL liberar todas as questões (`cacd_oficial` incluídas) e o Treino Livre.
9. **ACESSO-09** WHILE o aluno tem `AVULSO_FLASHCARDS` ativo, o sistema SHALL liberar todos os baralhos de flashcards.
10. **ACESSO-10** WHILE o aluno tem `AVULSO_ATUALIDADES` ativo, o sistema SHALL liberar todos os dossiês de Atualidades.
11. **ACESSO-11** WHILE o aluno tem `AVULSO_IDIOMAS_4` ativo, o sistema SHALL liberar as 4 frentes de Idiomas e Literatura (`ING`, `ESP`, `FR`, `LIT`).
12. **ACESSO-12** WHILE o aluno tem `AVULSO_IDIOMA_1` ativo, o sistema SHALL liberar só a frente gravada em `escopo_extra` dessa licença.
13. **ACESSO-13** WHILE o aluno tem `AVULSO_DISCURSIVAS` ativo, o sistema SHALL liberar a correção de Discursivas 2ª Fase.
14. **ACESSO-14** WHILE o aluno tem `AVULSO_SIM_INI_CICLO` ativo, o sistema SHALL liberar todo simulado de nível `iniciante`; com `AVULSO_SIM_ADV_CICLO` ativo, todo simulado de nível `avancado`.
15. **ACESSO-15** WHILE o aluno tem uma compra em `simulados_avulsos_comprados`, o sistema SHALL liberar só o simulado daquele `simulado_id`.
16. **ACESSO-16** WHILE o aluno tem mais de uma licença ativa, o sistema SHALL liberar um recurso quando qualquer uma delas o libera.
17. **ACESSO-17** IF uma licença tem `status` diferente de `ativa`, `inicio_em` depois do momento do pedido, `fim_em` igual ou anterior a ele, ou outro `concurso_id` THEN o sistema SHALL ignorá-la na decisão (RN-018, RN-022).
18. **ACESSO-18** O sistema SHALL tratar a licença de cortesia (`cortesia = true`) como a paga do mesmo produto (RN-021).
19. **ACESSO-41** IF a compra unitária de simulado tem um pagamento com status diferente de `confirmado` (estornado, chargeback, recusado ou pendente) THEN o sistema SHALL ignorá-la na decisão; a compra sem pagamento (cortesia) vale.

**Independent Test**: com licenças montadas em memória, `podeAcessar` devolve liberado ou recusado com o motivo para cada produto, recurso e licença vencida, sem banco.

---

### P1: Cotas da degustação Free ⭐ MVP

**User Story**: Como aluno sem licença de um módulo, quero experimentar a degustação da PRD e voltar ao que já abri, para conhecer o produto antes de pagar.

**Why P1**: A degustação é a porta de venda (RN-001) e a cota é o que mais quebra sob concorrência.

**Acceptance Criteria**:

1. **ACESSO-19** WHEN um aluno sem licença que cubra o módulo abre um item de cota ainda não contado, com menos itens contados que o limite, THEN o sistema SHALL liberar o item e gravá-lo em `consumo_free` (usuário, concurso, recurso, id do item).
2. **ACESSO-20** IF o aluno sem licença do módulo já tem o limite de itens contados e abre um item ainda não contado THEN o sistema SHALL recusar com o motivo `cota_free_esgotada` e não gravar nada em `consumo_free`.
3. **ACESSO-21** WHEN o aluno abre um item já gravado em `consumo_free` THEN o sistema SHALL liberá-lo sem contar de novo, mesmo com o limite atingido e mesmo depois de uma licença ter acabado (RN-001, RN-020).
4. **ACESSO-22** WHILE o aluno tem licença que cobre o módulo, o sistema SHALL liberar o item sem gravar nada em `consumo_free`.
5. **ACESSO-23** O sistema SHALL contar cada arquivo de apostila como um item, as duas trilhas do mesmo subtópico em separado, até o limite `free_apostilas` de `configuracoes` (8).
6. **ACESSO-24** WHEN o servidor entrega o enunciado de uma questão a um aluno sem licença de questões THEN o sistema SHALL contar a questão na cota da origem dela: `free_questoes_mesma_banca` (40) para `mesma_banca` e `free_questoes_inedita` (40) para `inedita`, cada uma com o seu limite.
7. **ACESSO-25** IF um aluno sem licença de questões pede uma questão `cacd_oficial` THEN o sistema SHALL recusar com o motivo `cacd_oficial`, sem gravar nada em `consumo_free`, mesmo com as cotas sobrando (RN-001).
8. **ACESSO-26** IF um aluno sem Passaporte e sem `AVULSO_QUESTOES` pede o Treino Livre THEN o sistema SHALL recusar com o motivo `plano` (RN-006).
9. **ACESSO-27** O sistema SHALL contar cada baralho de flashcards (o de um subtópico) como um item, até o limite `free_baralhos` de `configuracoes` (8).
10. **ACESSO-28** WHILE o aluno não tem licença de Atualidades, o sistema SHALL liberar só os dossiês com `amostra_free = true`, sem gravar em `consumo_free`, e recusar os outros com o motivo `plano`.
11. **ACESSO-29** WHILE o aluno não tem licença da frente de Idiomas ou Literatura, o sistema SHALL liberar em cada frente 1 Teste de Nível e `free_rodadas_idiomas_por_frente` (3) rodadas, cada frente com a sua contagem, e o relatório `.docx` da frente.
12. **ACESSO-30** IF o aluno sem licença da frente já fez o Teste de Nível dela, ou as 3 rodadas, THEN o sistema SHALL recusar o próximo com o motivo `cota_free_esgotada`.
13. **ACESSO-31** WHEN uma rodada de Idiomas ou uma correção de discursiva de cota é pedida THEN o sistema SHALL reservar o item na cota antes da chamada de IA e confirmá-lo só depois que ela terminar com sucesso.
14. **ACESSO-32** WHILE o aluno não tem licença que cubra Discursivas, o sistema SHALL liberar `free_discursivas` (2) correções na vida da conta, em qualquer uma das discursivas.
15. **ACESSO-33** IF a chamada de IA de uma rodada ou correção reservada falha THEN o sistema SHALL liberar a reserva, sem contar o item.
16. **ACESSO-34** IF um aluno sem licença que cubra um simulado sem `simulado_free` pede esse simulado THEN o sistema SHALL recusar com o motivo `plano`.
17. **ACESSO-35** WHILE o aluno tem Passaporte, o pacote de simulados do nível do simulado ou a compra unitária dele, o sistema SHALL liberar a entrada dos erros desse simulado no Caderno de Erros e o botão "Treinar minhas 10 maiores lacunas agora"; sem nenhuma dessas licenças, SHALL recusar com o motivo `plano` (RN-005).
18. **ACESSO-36** IF dois ou mais pedidos do mesmo aluno para a mesma cota chegam ao mesmo tempo THEN o sistema SHALL contar no máximo o limite, recusando os que passarem dele.
19. **ACESSO-37** O sistema SHALL contar as cotas por concurso: o consumo num concurso não conta em outro.
20. **ACESSO-42** WHEN o servidor decide o acesso a um lote de itens e só parte cabe na cota THEN o sistema SHALL liberar e contar os itens até o limite, na ordem do lote, devolver os demais como trancados com o motivo da recusa (sem o conteúdo deles), responder o lote sem erro e gravar um único evento `acesso_recusado` para o lote.

**Independent Test**: no `kofi_test`, um aluno Free abre 8 apostilas, a 9ª é recusada, a 1ª reabre; 10 pedidos simultâneos da 40ª questão gravam uma só.

---

### P1: Recusa e ponto de bloqueio ⭐ MVP

**User Story**: Como produto, quero saber onde cada aluno foi barrado, e o aluno precisa receber o motivo, para o Modal de Destravamento oferecer o plano certo.

**Why P1**: A 011a abre o modal a partir da recusa, e a PRD pede o registro de `ponto_bloqueio`.

**Acceptance Criteria**:

1. **ACESSO-38** WHEN o servidor recusa um acesso THEN a API SHALL responder 403 com `{ erro: { codigo: "sem_acesso", mensagem, motivo, ponto } }`, com a mensagem "Este conteúdo não está liberado no seu plano.", em que `motivo` é `plano`, `cota_free_esgotada` ou `cacd_oficial` e `ponto` é o recurso recusado.
2. **ACESSO-39** WHEN o servidor recusa um acesso THEN o sistema SHALL gravar uma linha em `eventos_produto` com `nome_evento` `acesso_recusado`, o usuário, o concurso, `ponto_bloqueio` igual ao recurso e o motivo em `metadata_json`.
3. **ACESSO-40** IF a gravação do evento de recusa falha THEN o sistema SHALL responder a recusa do mesmo jeito e mandar a falha ao Sentry.

**Independent Test**: uma rota de teste que chama o serviço com um aluno Free sem cota devolve o 403 com motivo e ponto, e a linha aparece em `eventos_produto`.

---

## Sources

- `docs/engenharia/PRD_Kofi_CACD_v2.1.md` — REQ-029 (matriz); RN-001, RN-002, RN-004, RN-005, RN-006, RN-018, RN-020, RN-021, RN-022, RN-029, RN-030, RN-031; NFR-006, NFR-012; Parte 1 §2.2 e §2.3 (códigos de produto); REQ-010 (quem recebe os erros do simulado no caderno); REQ-011 (`ponto_bloqueio`); REQ-034 (`amostra_free` nos dossiês); Parte 3 §3.3 (`consumo_free` por usuário, concurso e recurso).
- `docs/engenharia/dominio-kofi.md` — planos e degustação.
- `docs/engenharia/roteiro-onda-1.md` — linha da `029`, §4 (`podeAcessar.ts` escrito de uma vez; cotas usadas por `006`, `007b`, `033`, `034`, `036a`), perguntas 9 e 14.
