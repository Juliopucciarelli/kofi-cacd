# req-017a-arvore-carga-edital Specification

**Approved**: 2026-12-24 - user: "Sim, aprovo" (à pergunta "Você aprova a spec atualizada?", depois do modelo assíncrono, do arquivo guardado e da regra de nível; a primeira aprovação foi "Sim")

## Problem Statement

A árvore do edital (14 frentes, 251 itens oficiais e 389 subtópicos, com fronteiras, bibliografia e incidências) existe só no CSV da carga editorial; a tabela `assuntos` está vazia e a `vw_atlas` nunca foi preenchida. Raio-X, questões, apostilas, flashcards e cronograma se ligam a subtópicos, então nenhuma dessas features começa sem a árvore no banco. O Admin precisa carregar e recarregar a árvore por um arquivo, vendo antes o que vai mudar, e esse importador com prévia é a base dos importadores das features `018a` e `019`.

## Goals

- [ ] O Admin carrega o CSV do Raio X em `/admin/raiox`, vê a prévia sem nada gravado e confirma; os 654 registros do CSV convertido para A–D entram na base.
- [ ] Reimportar o mesmo arquivo não muda nada, e nenhuma importação apaga ou desativa um assunto que já existe.
- [ ] Todo subtópico gravado tem faixa A–D vinda do CSV, e a `vw_atlas` mostra essa faixa depois da carga.

## Out of Scope

| Feature | Reason |
| --- | --- |
| Ver e editar a árvore (CRUD, arrastar e soltar, edição em massa, exportação CSV) | `req-017b-arvore-edicao-admin`. |
| Faixa nas questões | A questão usa a faixa do subtópico (AD-014); quem mostra é a `018a`/`006`. |
| Desativar ou apagar assuntos que saíram do CSV | O dono escolheu "Manter e listar na prévia (Recommended)"; a decisão sobre eles fica na edição (`017b`). |
| Converter os rótulos de texto do CSV atual para A–D | O importador só aceita a letra (AD-014); a conversão é feita no arquivo, fora do sistema. |
| CRUD de concursos | `req-016-multi-concurso`; aqui o Admin só escolhe entre os concursos que já existem. |
| Mudar o nível de um assunto existente | O dono escolheu "Recusar qualquer mudança de nível"; fica para a edição da árvore (`017b`). |
| Telas e regras do aluno sobre a árvore (Raio-X, pílula de faixa) | `req-007a-raiox-edital`. |

---

## Must never

| # | Must never | Criterion |
| --- | --- | --- |
| N1 | Uma importação apagar ou desativar um assunto que já existe | ARVORE-08 |
| N2 | Um subtópico gravado sem faixa A, B, C ou D | ARVORE-13 |
| N3 | A prévia gravar qualquer coisa no banco | ARVORE-03 |
| N4 | Aluno ou visitante ver a tela ou chamar a importação | ARVORE-22 |
| N5 | Reimportar, ou confirmar duas vezes ao mesmo tempo, duplicar um assunto | ARVORE-09, ARVORE-20, ARVORE-27 |

## External behavior

None - a importação lê um arquivo enviado pelo navegador e grava no Postgres do próprio sistema; nenhum serviço de terceiros é chamado.

## Assumptions & Open Questions

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Concurso de destino | O Admin escolhe entre os concursos cadastrados; o CACD vem selecionado | A seed tem o CACD ativo; a `016` cria os outros | y - Q10: o dono mudou só o tamanho do arquivo |
| Quando a `vw_atlas` é atualizada | Pelo próprio job da importação, logo depois de gravar; a REQ-017 dá até 15 min | Atualizar na hora cumpre o prazo sem um job periódico | y - Q10: o dono mudou só o tamanho do arquivo |
| `ordem` e `ordem_edital` | `ordem` vem da coluna `ordem` do CSV (posição entre irmãos); `ordem_edital` é a posição da linha no arquivo | O CSV não tem `ordem_edital`; a ordem do arquivo segue o edital | y - Q10: o dono mudou só o tamanho do arquivo |
| Colunas vazias `alvo_acerto`, `min_respostas`, `janela` | Ficam 95, 10 e 20, os padrões da tabela | 251 linhas de nível 2 vêm vazias nessas colunas | y - Q10: o dono mudou só o tamanho do arquivo |

**Open questions:** none - all resolved or logged above.

## Answers

- Q1 Faixa do CSV: "A faixa de incidência é registrada na questão. A faixa A indica que o tema da questão tem uma incidência Alta nas ultimas 3 provas do concurso, B é Média, C é Baixa e D Muito Baixa." - levou às perguntas Q5 a Q7; AD-014
- Q2 Itens de nível 2 sem pai: "Deduzir pelo código dos filhos (Recommended)" - criteria ARVORE-10, ARVORE-11
- Q3 Códigos ausentes na reimportação: "Manter e listar na prévia (Recommended)" - criteria ARVORE-02, ARVORE-08; Out of Scope (desativar ou apagar)
- Q4 Linhas com erro: "Importar só as válidas" - criteria ARVORE-12, ARVORE-14, ARVORE-15, ARVORE-07
- Q5 Onde mora a faixa: "No subtópico; a questão herda (Recommended)" - criterion ARVORE-18; AD-014; Out of Scope (faixa nas questões)
- Q6 Base da faixa (últimas 3 provas): "Só incidencia_2024_2026 (Recommended)" - superada pela Q7: a faixa não é calculada (AD-014); nenhum critério
- Q7 Cortes das faixas: "Não entendi a questão sobre os cortes. Me explique melhor" e, depois da explicação, "As faixas dos sub-tópicos devem ser definidas no CSV de importação, a a faixa das questões também. Nao permitir importar sub tópicos sem faixa de incidência. Sempre usar a faixa do sub-tópico na faixa da questão." - criteria ARVORE-13, ARVORE-18; AD-014; Out of Scope (faixa nas questões)
- Q8 Formato da faixa: "Usar A, B, C ou D, porém no front usar os nomes \"Muito Alta\", \"Alta\", \"Média\" e \"Complementar\"" - criteria ARVORE-13, ARVORE-19, ARVORE-02; AD-014
- Q9 Nome acima de 300 caracteres: "Aumentar para 1000 caracteres" - criteria ARVORE-17, ARVORE-12
- Q10 Padrões (5 MB, concurso com o CACD selecionado, `vw_atlas` logo após a confirmação, `ordem`/`ordem_edital`, 95/10/20): "Arquivo até 25Mb" - criterion ARVORE-15 (limite de 25 MB); os outros padrões ficam como em Assumptions
- Q11 Must never: "Apagar ou desativar assunto, Subtópico sem faixa, Prévia gravar, Aluno importar / duplicar" - criteria ARVORE-08, ARVORE-13, ARVORE-03, ARVORE-22, ARVORE-09, ARVORE-20 (Must never N1 a N5)
- Q12 Arquitetura (Design, depois da aprovação): "Assincrona por Job com o front-end acompanhando a conclusão da importação de cada pacote. A importação deve ter status de, em andamento e concluída. A importação deve ser auditada." - criteria ARVORE-04, ARVORE-25, ARVORE-26, ARVORE-23, ARVORE-21
- Q13 Falha no meio do job: "Tudo ou nada" - criterion ARVORE-16
- Q14 Status: "Só em andamento, concluída e falhou" - criteria ARVORE-04, ARVORE-16, ARVORE-26
- Q15 Confirmação com outra em andamento: "Recusar a segunda (Recommended)" - criteria ARVORE-27, ARVORE-20
- Q16 Prévia no job: "Não, prévia na hora (Recommended)" - criteria ARVORE-02, ARVORE-03, ARVORE-28
- Q17 Arquivo depois do job (proposta: apagar ao terminar): "Guardar o arquivo importado para auditoria." - criterion ARVORE-29
- Q18 Mudança de nível de assunto existente (revisão do plano, R5): "Recusar qualquer mudança de nível" - criterion ARVORE-30; Out of Scope (mudar nível fica na edição, `017b`)
- Q19 Nome da ferramenta (depois da C1): "Troque alguns termos da ferramenta no projeto todo: /assuntos = /raiox / assuntos = raio x / árvore de assuntos = raio x / arquivo CSV da árvore = CSV do Raio X / Importação da árvore falhou/iniciada/concluída = Importação do raio x falhou/iniciada/concluída"; alcance: "Tudo, inclusive código"; grafia: "\"Raio X\" sempre (Recommended)" - criteria ARVORE-01, ARVORE-22, ARVORE-23, ARVORE-24, ARVORE-26; AD-015

## User Stories

### P1: Carregar a árvore com prévia ⭐ MVP

**User Story**: Como Admin, quero enviar o CSV do Raio X e ver o que vai mudar antes de gravar, para carregar o edital sem estragar o que já existe.

**Why P1**: Sem a árvore no banco, nenhuma feature de estudo começa.

**Acceptance Criteria**:

1. **ARVORE-01** WHEN um Admin abre `/admin/raiox` THEN the system SHALL mostrar o título "Raio X", a escolha do concurso (os concursos cadastrados, com o CACD selecionado), o campo "CSV do Raio X" e os totais do Raio X do concurso escolhido: frentes (nível 1), itens (nível 2) e subtópicos (nível 3).
2. **ARVORE-02** WHEN o Admin envia um CSV válido e pede a prévia THEN the system SHALL mostrar, para o concurso escolhido: quantos assuntos são novos, quantos mudam, quantos ficam iguais, os códigos que estão no banco e não vieram no arquivo, quantos pais foram deduzidos, os subtópicos por faixa com os nomes "Muito Alta", "Alta", "Média" e "Complementar", e cada linha recusada com número da linha, coluna e motivo.
3. **ARVORE-03** WHEN a prévia é gerada THEN the system SHALL não gravar nada em `assuntos`, `auditoria` ou qualquer outra tabela.
4. **ARVORE-04** WHEN o Admin confirma a importação THEN the system SHALL criar a importação com status "Em andamento", enfileirar o job que grava os assuntos novos e os alterados do concurso escolhido, e, quando o job termina, mostrar o status "Concluída" e quantos foram criados, alterados, mantidos e recusados.
5. **ARVORE-05** WHEN uma linha é gravada THEN the system SHALL guardar `codigo`, pai, `nivel_arvore`, `ordem`, `nome`, `codigo_edital_literal`, `escopo_fase`, `incidencia_2003_2018`, `incidencia_2024_2026`, `incidencia_discursivas`, `incidencia_propria_tps` (em `incidencia_propria`), `incidencia_indice_peso_total`, `faixa_incidencia_ref`, `alvo_acerto`, `min_respostas`, `janela`, `descritor_analitico`, `fronteira_entra`, `fronteira_exclui` e `bibliografia_primaria_md` com o valor do arquivo, e `ordem_edital` com a posição da linha no arquivo.
6. **ARVORE-06** WHEN `alvo_acerto`, `min_respostas` ou `janela` vêm vazios THEN the system SHALL gravar 95, 10 e 20, respectivamente.
7. **ARVORE-07** WHEN o CSV tem linhas recusadas e o Admin confirma THEN the system SHALL gravar só as linhas válidas e listar as recusadas no resultado.
8. **ARVORE-08** WHEN um código existe no banco para o concurso e não vem no arquivo THEN the system SHALL manter o assunto sem nenhuma alteração, inclusive `ativo`, e listá-lo na prévia como ausente.
9. **ARVORE-09** WHEN o Admin importa de novo um arquivo igual ao que está no banco THEN the system SHALL mostrar todos os assuntos como iguais e não alterar nenhuma linha, nem `updated_at`.
10. **ARVORE-10** WHEN uma linha de nível 2 vem sem `pai_codigo` e todos os filhos dela no arquivo começam pelo mesmo prefixo antes do `-` (ex.: `PI1` em `PI1-3.1.U`), igual ao `codigo_edital_literal` de uma frente sem os espaços (ex.: `PI 1`) THEN the system SHALL ligar a linha a essa frente e contá-la em "pais deduzidos".
11. **ARVORE-11** IF uma linha de nível 2 vem sem `pai_codigo` e não tem filhos, ou os filhos têm prefixos diferentes, ou nenhuma frente corresponde ao prefixo THEN the system SHALL recusar a linha com o motivo "Pai não informado".
12. **ARVORE-12** IF uma linha tem `codigo` vazio ou com mais de 64 caracteres, `codigo` repetido no arquivo, `nome` vazio ou com mais de 1000 caracteres, `nivel_arvore` fora de 1 a 3, `pai_codigo` que não existe no arquivo nem no banco do concurso, pai cujo nível não é o nível da linha menos 1, nível 1 com pai, `escopo_fase` fora de `1a_fase_tps`, `1a_e_2a_fase` e `2a_fase_exclusiva`, incidência que não é inteiro maior ou igual a zero, ou `alvo_acerto` fora de 1 a 100 THEN the system SHALL recusar a linha com a coluna e o motivo.
12. **ARVORE-30** IF uma linha traz um `codigo` que já existe no banco do concurso com outro `nivel_arvore` THEN the system SHALL recusar a linha com a coluna `nivel_arvore` e o motivo "O nível de um assunto existente não muda pela importação".
13. **ARVORE-13** IF uma linha de nível 3 vem com `faixa_incidencia_ref` vazio ou diferente de `A`, `B`, `C` e `D` THEN the system SHALL recusar a linha com o motivo "Subtópico sem faixa de incidência A, B, C ou D".
14. **ARVORE-14** IF o pai de uma linha foi recusado THEN the system SHALL recusar também a linha, com o motivo "Pai recusado (linha N)", onde N é a linha do pai.
15. **ARVORE-15** IF o arquivo não é CSV em UTF-8, passa de 25 MB, não tem as colunas `codigo`, `pai_codigo`, `nivel_arvore`, `ordem`, `nome` e `faixa_incidencia_ref` no cabeçalho, ou não tem nenhuma linha THEN the system SHALL recusar o arquivo inteiro com o motivo e não gravar nada.
16. **ARVORE-16** IF a gravação falha em qualquer pacote e as tentativas automáticas do job se esgotam THEN the system SHALL não deixar nenhuma linha daquela importação gravada e mostrar a importação com o status "Falhou".
17. **ARVORE-17** WHEN uma linha traz `nome` com até 1000 caracteres THEN the system SHALL gravar o nome inteiro.
18. **ARVORE-25** WHILE a importação está "Em andamento" the system SHALL mostrar na tela, sem o Admin recarregar a página, quantos pacotes de 500 linhas já foram processados do total.
19. **ARVORE-26** WHEN o Admin abre `/admin/raiox` THEN the system SHALL mostrar a última importação do concurso escolhido, com status, data, Admin que confirmou e, quando "Concluída", as contagens.
20. **ARVORE-27** IF o Admin confirma uma importação enquanto outra do mesmo concurso está "Em andamento" THEN the system SHALL recusar a nova com a mensagem "Já existe uma importação em andamento para este concurso" e não enfileirar nada.
21. **ARVORE-28** WHEN o job processa a importação THEN the system SHALL validar de novo o arquivo confirmado contra o banco daquele momento, e gravar o resultado dessa validação.
22. **ARVORE-29** WHEN uma importação termina como "Concluída" ou "Falhou" THEN the system SHALL manter guardados na importação o arquivo confirmado, com o nome original e o conteúdo exato, ligados à importação registrada na auditoria.
23. **ARVORE-31** IF uma linha traz `ordem` ou incidência inteira acima de 2147483647, `incidencia_propria_tps` ou `incidencia_indice_peso_total` acima de 99999999, ou `min_respostas` ou `janela` acima de 32767 THEN the system SHALL recusar a linha com a coluna e o motivo "Valor acima de N", onde N é o limite da coluna, e gravar as demais linhas válidas. (Acrescentado no fix pass da verificação, achado 1; aplica a resposta Q4 "Importar só as válidas" ao limite das colunas do banco.)

**Independent Test**: Com o banco de teste vazio, enviar um CSV de amostra, ver a prévia, confirmar e conferir as linhas de `assuntos`; enviar de novo e ver tudo igual.

---

### P1: Faixa da árvore na `vw_atlas` ⭐ MVP

**User Story**: Como Admin, quero que a faixa de cada subtópico venha do CSV e apareça no Atlas logo depois da carga, para que Raio-X, cronograma e questões usem a faixa definida pela equipe editorial.

**Why P1**: Raio-X (`007a`), cronograma (`004a`) e questões leem a faixa da `vw_atlas`.

**Acceptance Criteria**:

1. **ARVORE-18** The system SHALL mostrar na `vw_atlas`, para cada subtópico ativo que não é `2a_fase_exclusiva`, a faixa gravada em `faixa_incidencia_ref`.
2. **ARVORE-19** The system SHALL dar às faixas os nomes "Muito Alta" (A), "Alta" (B), "Média" (C) e "Complementar" (D) onde elas aparecem.
3. **ARVORE-20** WHEN duas confirmações do mesmo concurso chegam ao mesmo tempo THEN the system SHALL criar uma só importação, recusar a outra como em ARVORE-27 e terminar com cada código uma única vez no concurso.
4. **ARVORE-21** WHEN uma importação termina como "Concluída" THEN the system SHALL atualizar a `vw_atlas` em até 15 minutos da confirmação.

**Independent Test**: Importar o CSV de amostra e ler a `vw_atlas` depois do job: cada subtópico tem a letra do arquivo.

---

### P1: Só o Admin importa ⭐ MVP

**User Story**: Como dono, quero que só um Admin carregue a árvore e que cada carga fique registrada, para saber quem mudou o edital e quando.

**Acceptance Criteria**:

1. **ARVORE-22** IF um aluno ou um visitante sem sessão abre `/admin/raiox` ou chama a API de prévia ou de confirmação THEN the system SHALL negar o acesso como as demais telas e rotas do Admin (página: volta para `/admin/entrar` ou `/inicio`; API: 401 sem sessão, 403 para aluno) e não ler nem gravar nada.
2. **ARVORE-23** WHEN uma importação é confirmada, termina como "Concluída" ou termina como "Falhou" THEN the system SHALL gravar na auditoria, em nome do Admin que confirmou e com o concurso, a ação `assuntos.importacao_iniciada`, `assuntos.importacao_concluida` (com as contagens de criados, alterados, mantidos e recusados) ou `assuntos.importacao_falhou`, mostradas em `/admin/auditoria` como "Importação do Raio X iniciada", "Importação do Raio X concluída" e "Importação do Raio X falhou".
3. **ARVORE-24** WHEN um Admin entra no painel THEN the system SHALL mostrar "Raio X" no menu lateral, levando a `/admin/raiox`.

**Independent Test**: Chamar as rotas com sessão de aluno e sem sessão (403 e 401) e conferir a linha de auditoria depois de uma confirmação.

---

## Implicit dimensions

| Dimension | Coverage |
| --- | --- |
| Input validation & bounds | ARVORE-12, ARVORE-13, ARVORE-15, ARVORE-17 |
| Failure / partial-failure states | ARVORE-07, ARVORE-14, ARVORE-16 |
| Idempotency / retry / duplicate handling | ARVORE-09, ARVORE-20 |
| Auth boundaries & rate limits | ARVORE-22; limite de taxa N/A because só Admins autenticados chamam as rotas |
| Concurrency / ordering | ARVORE-20 |
| Data lifecycle / expiry | ARVORE-29: o arquivo confirmado fica guardado na importação, sem prazo de remoção (auditoria); a prévia não guarda nada |
| Observability | ARVORE-23 |
| External-dependency failure | N/A because nenhum serviço externo é chamado |
| State-transition integrity | ARVORE-08 (nada é desativado nem apagado) |

## Differences from the source

| Source shows | Product shows | Confirmed |
| --- | --- | --- |
| REQ-017: Faixas `A–D` calculadas pelo recálculo da `vw_atlas` (`A 40%`, `B 60%`, `C 75%`, `D restante`) | A faixa de cada subtópico vem do CSV (A, B, C ou D) e a `vw_atlas` só a expõe | y - AD-014 |
| CSV da carga: `faixa_incidencia_ref` com rótulos de texto ("Muito Alta (Top 45)" etc.) | O importador aceita só a letra A, B, C ou D | y - AD-014 |
| REQ-017: "Árvore de Assuntos" | A ferramenta do Admin se chama "Raio X", em `/admin/raiox` | y - AD-015 |

## Sources

- `docs/engenharia/PRD_Kofi_CACD_v2.1.md` - REQ-017 (importação CSV com prévia, colunas, `vw_atlas`, prazo de 15 min), RN-022 (escopo por concurso), ADR-19..20 (`vw_atlas`), seção de carga item 1 (`assuntos_arvore_kofi_cacd_2026_v2.csv`, 654 registros).
- `docs/engenharia/roteiro-onda-1.md` - escopo da `017a`: importador CSV com prévia, base dos demais importadores, `vw_atlas`, faixas.
- CSV da carga editorial `01_Edital_e_RaioX/assuntos_arvore_kofi_cacd_2026_v2.csv` (fora do repositório) - colunas, 63 itens de nível 2 sem pai, 2 nomes acima de 300 caracteres.
- `packages/db/prisma/migrations/0_init/migration.sql` - tabela `assuntos` e `vw_atlas` atuais.
- `.specs/STATE.md` - AD-014.
