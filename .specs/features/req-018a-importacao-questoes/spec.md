# req-018a-importacao-questoes Specification

**Approved**: 2026-12-24 - user: "ok" (à pergunta "Você aprova a spec revista da `req-018a`, com as discursivas como novo tipo em `questoes` e a remoção de `discursivas_questoes`?"; reaberta depois da S1 pelas discursivas, Q15 a Q26; as aprovações anteriores foram "sim" e "Aprovo (Recommended)"; depois, a revisão do plano trouxe as respostas Q27 a Q29, que o dono deu e que mudaram IMPQ-10, IMPQ-12 e IMPQ-24)

## Problem Statement

O banco de 16.306 questões objetivas (14.224 oficiais Cebraspe/CACD em dois CSVs e 2.082 inéditas Kofi num TSV) e as 447 discursivas oficiais da 2ª fase (um JSON por questão) existem só nos arquivos da carga editorial; a tabela `questoes` está vazia. Resolução de questões (`006`), treino livre (`008`), simulados (`020a`), alertas (`021`) e as discursivas com IA (`036a`, `036b`) dependem dele. O Admin precisa carregar e recarregar as questões por um arquivo, com prévia antes de gravar, reaproveitando o importador do Raio X (`017a`). O dono decidiu que as discursivas são um terceiro tipo de questão, na mesma tabela e no mesmo importador (Q16, Q17).

## Goals

- [ ] O Admin carrega o CSV de questões em `/admin/questoes`, vê a prévia sem nada gravado e confirma; as questões dos arquivos convertidos (13.449 certo/errado, 773 de múltipla escolha, 2.082 inéditas e 447 discursivas) entram na base, cada uma ligada aos seus subtópicos do Raio X.
- [ ] Cada discursiva fica com o padrão de resposta, a rubrica, a avaliação linguística e as cinco versões-âncora, guardados só no servidor.
- [ ] Reimportar o mesmo arquivo não muda nada, e nenhuma importação apaga ou desativa uma questão que não veio no arquivo.
- [ ] Toda troca de gabarito feita por importação fica na auditoria, com o gabarito anterior e a nova versão.

## Out of Scope

| Feature | Reason |
| --- | --- |
| Subir os PNGs de `media_questoes/` no Bucket | O dono escolheu "Validar caminho, subir fora (Recommended)": o importador só confere o caminho; o Bucket e o envio dos arquivos ficam para quando o Bucket existir. |
| Recalcular acertos, Caderno de Erros e notas quando o gabarito muda (RN-023) | `req-018b-gestao-e-retificacao-questoes`; a importação só grava e audita a troca (Q5). |
| Ler o TSV das inéditas ou outros layouts | O dono respondeu "O importador reconhece um único formato"; o TSV é convertido para o CSV antes da carga. |
| Converter os arquivos da carga editorial | Feita fora do sistema, por script fora do repositório (Q7); o importador só aceita o formato único. |
| Montar simulados com os itens `exclusiva_simulado` (TSVs `SIMULADO_01_*`) | `req-020a-simulados-montagem`. |
| Editar, anular ou inativar uma questão pela tela, triagem de reportes | `req-018b-gestao-e-retificacao-questoes`. |
| Mostrar questões ao aluno, imagens na tela | `req-006-resolucao-questoes`. |
| Mostrar discursivas ao aluno, redigir e corrigir com IA | `req-036a-discursivas-acervo-redacao` e `req-036b-discursivas-correcao-ia`, que passam a ler as discursivas de `questoes` (AD-016). |
| Tirar as discursivas de resolução, treino e simulados objetivos | Cada feature que escolhe questões objetivas (`006`, `008`, `020a`) filtra `tipo` (AD-016); esta feature só grava. |
| `amostra_free` e `reconstrucao_documental_fiel` das discursivas | `amostra_free` não vem nos JSONs e a cota Free das discursivas vale para qualquer uma (roteiro, pergunta 9); `reconstrucao_documental_fiel` não tem uso na PRD. |

---

## Must never

| # | Must never | Criterion |
| --- | --- | --- |
| N1 | Uma importação apagar ou desativar uma questão que não veio no arquivo | IMPQ-08 |
| N2 | Uma questão gravada sem nenhum subtópico (nível 3) do Raio X ligado | IMPQ-12 |
| N3 | A prévia gravar qualquer coisa no banco | IMPQ-03 |
| N4 | Aluno ou visitante ver a tela ou chamar a importação | IMPQ-22 |
| N5 | A mesma questão (concurso + código) gravada duas vezes, por reimportação ou confirmação simultânea | IMPQ-09, IMPQ-20 |
| N6 | O padrão de resposta, a rubrica, a avaliação linguística ou as versões-âncora de uma discursiva saírem do servidor (RN-038) | IMPQ-30 |
| N7 | Uma discursiva gravada sem padrão de resposta, rubrica ou versões-âncora, ou uma questão objetiva gravada sem gabarito | IMPQ-28 |

## External behavior

None - a importação lê um arquivo enviado pelo navegador e grava no Postgres do próprio sistema; o caminho das imagens só é conferido no texto, sem chamar o Bucket.

## Assumptions & Open Questions

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Valores `sim` e `não` | `exclusiva_simulado`, `anulada` e `ativo` vazios ficam `não`, `não` e `sim`, os padrões da tabela | Os arquivos da carga sempre preenchem essas colunas; o padrão vale para arquivos menores | y - Q9: o dono aceitou as colunas opcionais com os padrões do banco |
| Colunas obrigatórias e opcionais da discursiva | Obrigatórias numa discursiva: `padrao_resposta`, `disciplina`, `tipo_tarefa`, `rubrica_analitica_nc` (lista JSON com ao menos um quesito), `avaliacao_linguistica_banca` (objeto JSON) e `cinco_versoes_ancora` (lista JSON de 5). Opcionais: `idioma_resposta` (vazio fica `pt-BR`), `limite_oficial`, `valor_pontos` e `nota_atualizacao_2026`. Numa objetiva, essas colunas vêm vazias | A correção por IA (`036b`) precisa de rubrica, avaliação e âncoras; idioma, limite, pontos e nota têm padrão ou são só informativos | y - Q24 |
| `versao` da discursiva | Não sobe na reimportação: a discursiva não tem gabarito, e a `versao` só sobe com troca de gabarito | Leitura literal da Q10 | y - Q25 |
| Conversão das 447 | `id_questao` → `codigo`; `CESPE/UnB` → `CEBRASPE`; `rotulo_questao` → `questao_fonte`; `valor_pontos_original` → `valor_pontos`; `subcodigo_atlas_principal` e os secundários → `assuntos_codigos`, o principal primeiro e cada código uma vez (uma das 447 repete um código na lista; todos são subtópicos de nível 3 do CACD na `kofi`, conferido em 2026-12-24); `enunciado_oficial_verbatim` → `enunciado`; o texto da âncora 1 → `padrao_resposta` (Q21); `cacd_oficial`, `nuclear_direta` (Q23); `anulada` `sim` só em `CACD_2026_ING_Q2`, que o rótulo diz anulada (Q31); um arquivo só, com o cabeçalho comum mais as colunas da discursiva | Os campos do JSON que já têm coluna em `questoes` usam a coluna dela | y - Q26 |
| Conversão das inéditas | Os 3 arquivos convertidos saem com o mesmo cabeçalho (as colunas do CSV das oficiais mais `alternativas_me`, `grupo_tronco` e `ancoragem_obra_ou_norma`); a `classificacao` das inéditas vem do `Mecanismo_Alvo`: M0, M1 e M2 → `nuclear_direta`; M3, M4 e M4B → `aprofundamento`; M5 (confusão com categorias vizinhas) → `fronteira_transversal`; banca `KOFI`, `categoria_origem` `inedita`, sem edital | O mecanismo diz se o item cobra o núcleo, vai além dele ou mistura com tema vizinho, que é o que a classificação separa; reimportar com a classificação editorial corrige depois | y - Q14 delegated |

**Open questions:** none - all resolved or logged above.

## Answers

- Q1 Formatos dos arquivos (CSV das oficiais e TSV das inéditas): "O importador reconhece um único formato, se a questão é inédita de outra fonte deve ser um atributo da questão." - criteria IMPQ-05, IMPQ-12, IMPQ-15; Out of Scope (TSV)
- Q2 Formato de `alternativas_me`: "Formato rígido + conversão (Recommended)" - criteria IMPQ-13; Out of Scope (conversão)
- Q3 Imagens no Bucket: "Validar caminho, subir fora (Recommended)" - criterion IMPQ-14; Out of Scope (Bucket)
- Q4 `nivel` "intermediario": "Gravar sem nível (Recommended)" - criterion IMPQ-06
- Q5 Gabarito diferente na reimportação: "Aceitar e auditar" - criteria IMPQ-10, IMPQ-24; Out of Scope (recálculo)
- Q6 Must never: "Apagar/desativar questão, Questão sem subtópico, Prévia gravar, Aluno importar / duplicar" - criteria IMPQ-08, IMPQ-12, IMPQ-03, IMPQ-22, IMPQ-09, IMPQ-20 (Must never N1 a N5)
- Q7 Conversão dos arquivos da carga: "Sim, fora do repo (Recommended)" - Out of Scope (conversão); check C2 em tasks.md
- Q8 Mesmo fluxo do Raio X (prévia na hora, job em pacotes de 500 tudo ou nada, 3 status, uma por concurso, arquivo guardado, acompanhamento, só as válidas, 20.000 linhas e 25 MB): "Igual ao Raio X (Recommended)" - criteria IMPQ-02, IMPQ-03, IMPQ-04, IMPQ-07, IMPQ-15, IMPQ-16, IMPQ-18, IMPQ-19, IMPQ-20, IMPQ-21
- Q9 Colunas obrigatórias (`codigo`, `concurso_sigla`, `banca_sigla`, `assuntos_codigos`, `categoria_origem`, `tipo`, `enunciado`, `gabarito`, `classificacao`; as demais opcionais): "Essas obrigatórias (Recommended)" - criteria IMPQ-15, IMPQ-05; Assumptions (padrões de `sim`/`não`)
- Q10 Quando a `versao` sobe: "Só com troca de gabarito (Recommended)" - criterion IMPQ-10
- Q12 Dificuldade das inéditas na conversão (`Nivel_Alvo` ou `Nivel_Juiz_1a5`): "Nivel_Juiz_1a5 (Recommended)" - Out of Scope (conversão); check C2 em tasks.md
- Q14 Classificação das 2.082 inéditas, que o TSV não traz: "A estrutura das quesdtões devem ser iguais, utilize o bom senso na hora de gerar o .csv  para importação" - Assumptions (classificação deduzida e cabeçalho único); Out of Scope (conversão); check C2 em tasks.md
- Q13 Código repetido em `assuntos_codigos` (achado R3 da revisão do plano): "Aprovo (Recommended)" - criterion IMPQ-12
- Q11 Tela `/admin/questoes`, título e menu "Questões", campo "CSV de questões", imagens `.png`/`.jpg`/`.jpeg` separadas por `;`: "Confirmo (Recommended)" - criteria IMPQ-01, IMPQ-26, IMPQ-14
- Q15 Pedido do dono durante a S1: "Continue, porém, gostaria de incluir um novo tipo de questão. As discursivas, que são questões abertas." - criteria IMPQ-01, IMPQ-12, IMPQ-27, IMPQ-28
- Q16 Onde as discursivas entram (a PRD as põe em `discursivas_questoes`, pela `019b`): "Novo tipo em questoes" - criteria IMPQ-27, IMPQ-31; Differences; AD-016
- Q17 Quais discursivas: "As 447 também" - criterion IMPQ-27; Differences (REQ-036 e REQ-019); check C1 e C2 em tasks.md
- Q18 No lugar do gabarito: "Padrão de resposta (Recommended)" - criteria IMPQ-27, IMPQ-28
- Q19 O que fazer com a S1 já escrita: "Fechar a S1, depois reespecificar (Recommended)" - Out of scope (ordem do trabalho, não do produto); tasks.md Handoff
- Q20 Campos próprios das 447 (disciplina, tipo de tarefa, idioma, limite oficial, valor em pontos, nota 2026, rubrica, avaliação linguística, 5 âncoras): "Sim, colunas novas (Recommended)" - criteria IMPQ-27, IMPQ-28, IMPQ-29, IMPQ-30
- Q21 De onde vem o `padrao_resposta` das 447 (espelho editorial `.md` ou primeira versão-âncora): "Detalhe melhor os padrões para eu decidir"; depois da tabela das três opções: "B. Âncora 1 (Recommended)" - Assumptions (conversão das 447); check C2 em tasks.md
- Q22 A tabela `discursivas_questoes`: "Remover e apontar para questoes (Recommended)" - criterion IMPQ-31; AD-016
- Q23 `classificacao` das discursivas: "nuclear_direta na conversão (Recommended)" - Assumptions (conversão das 447); check C2 em tasks.md
- Q24 Colunas obrigatórias e opcionais da discursiva, e as de discursiva vazias nas objetivas: "Confirmo (Recommended)" - criteria IMPQ-27, IMPQ-28, IMPQ-29; Assumptions
- Q25 `versao` da discursiva fica 1 na reimportação: "Sim, fica 1 (Recommended)" - criteria IMPQ-10, IMPQ-27; Assumptions
- Q26 Mapeamento dos JSONs das 447 para o CSV: "Confirmo (Recommended)" - Assumptions (conversão das 447); check C2 em tasks.md
- Q27 Mudar o teste BASE-12 para esperar só o que a migration das discursivas remove (achado R5 da revisão): "Pode mudar (Recommended)" - criterion IMPQ-31
- Q28 Reimportação que troca o tipo de uma questão existente (achado R9): "Aceitar e auditar" - criteria IMPQ-10, IMPQ-24
- Q29 Caractere nulo numa célula (achado R14): "Sim, recusar a linha (Recommended)" - criterion IMPQ-12
- Q30 Na validação, 15 das 447 discursivas passam do tamanho da coluna (`limite_oficial` até 151 caracteres, contra 120; o rótulo que vai para `questao_fonte` até 57, contra 40): "Ampliar colunas (Recommended)" - criterion IMPQ-32; check C2 em tasks.md
- Q31 `CACD_2026_ING_Q2` diz no rótulo que foi oficialmente anulada, sem campo de anulação no JSON: "Sim, anulada (Recommended)" - Assumptions (conversão das 447); check C2 em tasks.md
- Q32 Trocar nos testes de limite o valor recusado de 41 para 81 e de 121 para 256 caracteres: "Pode trocar (Recommended)" - criterion IMPQ-32
- Q33 Na validação dos convertidos, 161 questões oficiais (142 certo/errado, 19 de múltipla escolha) trazem `caderno` acima de 160 caracteres (até 185); a opção dizia "caderno vira VARCHAR(255) nas bases kofi_test e kofi, dentro do IMPQ-32; o teste de limite passa a recusar 256 em vez de 161": "Ampliar para 255 (Recommended)" - criterion IMPQ-32; check C1 em tasks.md
- Q34 O gate final lia o exemplo de caminho de imagem do IMPQ-14, escrito entre crases, como uma captura de tela; a opção era trocar só a formatação, sem mudar a regra: "Reescrever sem crases (Recommended)" - criterion IMPQ-14

## User Stories

### P1: Carregar as questões com prévia ⭐ MVP

**User Story**: Como Admin, quero enviar o CSV de questões e ver o que vai mudar antes de gravar, para carregar o banco sem estragar o que já existe.

**Why P1**: Sem questões no banco, resolução, treino e simulados não começam.

**Acceptance Criteria**:

1. **IMPQ-01** WHEN um Admin abre `/admin/questoes` THEN the system SHALL mostrar o título "Questões", a escolha do concurso (os concursos cadastrados, com o CACD selecionado), o campo "CSV de questões" e o total de questões do concurso escolhido por tipo: certo/errado, múltipla escolha e discursiva.
2. **IMPQ-02** WHEN o Admin envia um CSV válido e pede a prévia THEN the system SHALL mostrar, para o concurso escolhido: quantas questões são novas, quantas mudam, quantas ficam iguais, quantas estão no banco e não vieram no arquivo, as questões com gabarito trocado (código, gabarito anterior e novo), as válidas por tipo e por `categoria_origem`, e cada linha recusada com número da linha, coluna e motivo.
3. **IMPQ-03** WHEN a prévia é gerada THEN the system SHALL não gravar nada em `questoes`, `questao_assuntos`, `auditoria` ou qualquer outra tabela.
4. **IMPQ-04** WHEN o Admin confirma a importação THEN the system SHALL criar a importação com status "Em andamento", enfileirar o job que grava as questões novas e as alteradas do concurso escolhido em pacotes de 500 linhas, e, quando o job termina, mostrar o status "Concluída" e quantas foram criadas, alteradas, mantidas e recusadas.
5. **IMPQ-05** WHEN uma linha é gravada THEN the system SHALL guardar `codigo`, `grupo_tronco`, `categoria_origem`, `ano`, `fase`, `caderno`, `questao_fonte`, `numero_item`, `tipo`, `texto_base`, `referencia_texto_base`, `comando`, `enunciado`, `alternativas_me`, `imagens_media`, `gabarito`, `comentario_legado`, `comentario_cirurgico`, `ancoragem_obra_ou_norma`, `dificuldade`, `classificacao`, `nivel`, `exclusiva_simulado`, `status_triagem`, `status_vigencia`, `data_avaliacao_vigencia`, `anulada` e `ativo` com o valor do arquivo (vazios: `exclusiva_simulado` e `anulada` ficam `não`, `ativo` fica `sim`), a banca de `banca_sigla` e o edital de `edital_numero` do concurso; numa discursiva, também as colunas de IMPQ-27.
6. **IMPQ-06** WHEN `nivel` vem `intermediario` ou vazio THEN the system SHALL gravar a questão sem nível; `iniciante` e `avancado` são gravados como vieram.
7. **IMPQ-07** WHEN o CSV tem linhas recusadas e o Admin confirma THEN the system SHALL gravar só as linhas válidas e listar as recusadas no resultado.
8. **IMPQ-08** WHEN um código existe no banco para o concurso e não vem no arquivo THEN the system SHALL manter a questão e seus subtópicos sem nenhuma alteração, inclusive `ativo`, e contá-la na prévia como ausente.
9. **IMPQ-09** WHEN o Admin importa de novo um arquivo igual ao que está no banco THEN the system SHALL mostrar todas as questões como iguais e não alterar nenhuma linha, nem `updated_at`.
10. **IMPQ-10** WHEN uma linha traz um código que já existe no concurso com outro `gabarito`, inclusive quando o `tipo` muda e o gabarito de um dos lados é vazio (discursiva) THEN the system SHALL gravar o tipo e o gabarito novos e somar 1 à `versao` da questão; duas discursivas não têm gabarito, então a `versao` delas não muda (IMPQ-27).
11. **IMPQ-11** WHEN uma linha é gravada THEN the system SHALL ligar a questão aos subtópicos de `assuntos_codigos`, separados por `;`, com o primeiro marcado como principal, e, numa questão que já existe, deixar ligados só os subtópicos do arquivo.
12. **IMPQ-12** IF uma linha tem `codigo` vazio ou com mais de 80 caracteres, `codigo` repetido no arquivo, `concurso_sigla` diferente da sigla do concurso escolhido, `banca_sigla` que não existe, `edital_numero` que não é edital do concurso, `assuntos_codigos` vazio, com código repetido ou com um código que não é subtópico (nível 3) do Raio X do concurso, `categoria_origem` fora de `cacd_oficial`, `mesma_banca` e `inedita`, `tipo` fora de `certo_errado`, `multipla_escolha` e `discursiva`, `enunciado` vazio, `classificacao` fora de `nuclear_direta`, `aprofundamento` e `fronteira_transversal`, `nivel` fora de `iniciante`, `intermediario` e `avancado`, `dificuldade` fora de 1 a 5, `data_avaliacao_vigencia` que não é data `AAAA-MM-DD`, `exclusiva_simulado`, `anulada` ou `ativo` fora de `sim` e `não`, ou texto acima do limite da coluna (`grupo_tronco` e `fase` 80, `caderno` 160, `questao_fonte` 40, `numero_item` 24, `status_triagem` e `status_vigencia` 64), ou o caractere nulo (U+0000) em qualquer coluna, com o motivo "Caractere nulo no texto" THEN the system SHALL recusar a linha com a coluna e o motivo.
13. **IMPQ-13** IF uma questão `multipla_escolha` vem com `alternativas_me` vazio, fora do formato de uma alternativa por linha começando por `A) `, `B) ` e assim por diante, com menos de 4 ou mais de 5 alternativas, letras fora da sequência a partir de A, ou com `gabarito` que não é uma das letras das alternativas, ou uma questão `certo_errado` vem com `alternativas_me` preenchido ou `gabarito` diferente de `C` e `E` THEN the system SHALL recusar a linha com a coluna e o motivo; as alternativas válidas são gravadas como `[{"letra":"A","texto":"..."}, ...]`, na ordem do arquivo.
14. **IMPQ-14** IF `imagens_media` traz um caminho que não segue media_questoes/ seguido do nome do arquivo, com extensão png, jpg ou jpeg, separados por `;` THEN the system SHALL recusar a linha com a coluna `imagens_media` e o motivo "Caminho de imagem inválido".
15. **IMPQ-15** IF o arquivo não é CSV em UTF-8, passa de 25 MB ou de 20.000 linhas, não tem as colunas `codigo`, `concurso_sigla`, `banca_sigla`, `assuntos_codigos`, `categoria_origem`, `tipo`, `enunciado`, `gabarito` e `classificacao` no cabeçalho, ou não tem nenhuma linha THEN the system SHALL recusar o arquivo inteiro com o motivo e não gravar nada.
16. **IMPQ-16** IF a gravação falha em qualquer pacote e as tentativas automáticas do job se esgotam THEN the system SHALL não deixar nenhuma linha daquela importação gravada e mostrar a importação com o status "Falhou".
17. **IMPQ-17** WHEN uma linha traz o BOM do UTF-8 no início do arquivo, textos com quebras de linha ou aspas dentro de campos entre aspas THEN the system SHALL gravar o texto exato, sem o BOM.
18. **IMPQ-18** WHILE a importação está "Em andamento" the system SHALL mostrar na tela, sem o Admin recarregar a página, quantos pacotes de 500 linhas já foram processados do total.
19. **IMPQ-19** WHEN o Admin abre `/admin/questoes` THEN the system SHALL mostrar a última importação de questões do concurso escolhido, com status, data, Admin que confirmou e, quando "Concluída", as contagens.
20. **IMPQ-20** WHEN duas confirmações do mesmo concurso chegam ao mesmo tempo, ou uma chega enquanto outra está "Em andamento" THEN the system SHALL criar uma só importação, recusar a outra com a mensagem "Já existe uma importação em andamento para este concurso" e terminar com cada código uma única vez no concurso.
21. **IMPQ-21** WHEN o job processa a importação THEN the system SHALL validar de novo o arquivo confirmado contra o banco daquele momento, gravar o resultado dessa validação e manter guardados na importação o nome original e o conteúdo exato do arquivo.
22. **IMPQ-25** IF uma linha traz `ano` fora de 1900 a 2100 THEN the system SHALL recusar a linha com a coluna `ano` e o motivo "Valor fora de 1900 a 2100".
23. **IMPQ-27** WHEN uma linha `discursiva` é gravada THEN the system SHALL guardá-la sem gabarito e sem alternativas, com `padrao_resposta`, `disciplina`, `tipo_tarefa`, `idioma_resposta` (vazio: `pt-BR`), `limite_oficial`, `valor_pontos`, `nota_atualizacao_2026` e, como JSON, `rubrica_analitica_nc`, `avaliacao_linguistica_banca` e `cinco_versoes_ancora`, com o valor do arquivo; reimportada com outros valores, a discursiva é atualizada sem mudar a `versao`.
24. **IMPQ-28** IF uma linha `discursiva` vem com `gabarito` ou `alternativas_me` preenchido, `padrao_resposta`, `disciplina` ou `tipo_tarefa` vazio, `rubrica_analitica_nc` que não é uma lista JSON com ao menos um item, `avaliacao_linguistica_banca` que não é um objeto JSON, `cinco_versoes_ancora` que não é uma lista JSON de 5 itens, `valor_pontos` que não é número de 0 a 999,99, ou texto acima do limite da coluna (`disciplina` 64, `tipo_tarefa` 80, `idioma_resposta` 24, `limite_oficial` 120) THEN the system SHALL recusar a linha com a coluna e o motivo; uma questão certo/errado ou de múltipla escolha sem `gabarito` é recusada por IMPQ-13.
25. **IMPQ-29** IF uma linha certo/errado ou de múltipla escolha traz preenchida uma coluna só de discursiva (`padrao_resposta`, `disciplina`, `tipo_tarefa`, `idioma_resposta`, `limite_oficial`, `valor_pontos`, `nota_atualizacao_2026`, `rubrica_analitica_nc`, `avaliacao_linguistica_banca`, `cinco_versoes_ancora`) THEN the system SHALL recusar a linha com essa coluna e o motivo "Coluna só de discursiva".
26. **IMPQ-30** WHEN a prévia, a confirmação ou a última importação respondem, ou a tela `/admin/questoes` é montada THEN the system SHALL não incluir `padrao_resposta`, `rubrica_analitica_nc`, `avaliacao_linguistica_banca` nem `cinco_versoes_ancora` de nenhuma questão na resposta ou no HTML.
27. **IMPQ-31** WHEN as migrations desta feature rodam THEN the system SHALL aceitar `discursiva` como tipo de questão, ter em `questoes` as colunas de IMPQ-27, ligar cada correção de `discursivas_submissoes` a uma questão de `questoes` e não ter mais a tabela `discursivas_questoes`.
28. **IMPQ-32** WHEN as migrations desta feature rodam THEN the system SHALL aceitar em `questoes` até 80 caracteres em `questao_fonte`, até 255 em `caderno` e até 255 em `limite_oficial`, e a validação das linhas SHALL usar esses limites no lugar dos 40 e dos 160 de IMPQ-12 e dos 120 de IMPQ-28 (Q30, Q33).

**Independent Test**: Com o banco de teste vazio e um Raio X mínimo, enviar um CSV de amostra com uma questão de cada um dos três tipos, ver a prévia, confirmar e conferir `questoes` e `questao_assuntos`; enviar de novo e ver tudo igual.

---

### P1: Só o Admin importa, e cada troca de gabarito fica registrada ⭐ MVP

**User Story**: Como dono, quero que só um Admin carregue questões e que cada carga e cada troca de gabarito fiquem registradas, para saber quem mudou o banco e quando.

**Why P1**: Gabarito é o dado mais sensível do banco; a retificação (`018b`) parte desse registro.

**Acceptance Criteria**:

1. **IMPQ-22** IF um aluno ou um visitante sem sessão abre `/admin/questoes` ou chama a API de prévia, de confirmação ou da última importação THEN the system SHALL negar o acesso como as demais telas e rotas do Admin (página: volta para `/admin/entrar` ou `/inicio`; API: 401 sem sessão, 403 para aluno) e não ler nem gravar nada.
2. **IMPQ-23** WHEN uma importação de questões é confirmada, termina como "Concluída" ou termina como "Falhou" THEN the system SHALL gravar na auditoria, em nome do Admin que confirmou e com o concurso, a ação `questoes.importacao_iniciada`, `questoes.importacao_concluida` (com as contagens de criadas, alteradas, mantidas e recusadas) ou `questoes.importacao_falhou`, mostradas em `/admin/auditoria` como "Importação de questões iniciada", "Importação de questões concluída" e "Importação de questões falhou".
3. **IMPQ-24** WHEN a importação grava um gabarito diferente do que estava no banco THEN the system SHALL gravar na auditoria, em nome do Admin que confirmou, a ação `questoes.gabarito_alterado` com o código da questão, o gabarito anterior, o novo (vazio do lado discursivo quando o tipo muda) e a nova `versao`, mostrada em `/admin/auditoria` como "Gabarito alterado por importação".
4. **IMPQ-26** WHEN um Admin entra no painel THEN the system SHALL mostrar "Questões" no menu lateral, levando a `/admin/questoes`.

**Independent Test**: Chamar as rotas com sessão de aluno e sem sessão (403 e 401); importar, trocar um gabarito no arquivo, importar de novo e conferir as linhas de auditoria.

---

## Implicit dimensions

| Dimension | Coverage |
| --- | --- |
| Input validation & bounds | IMPQ-12, IMPQ-13, IMPQ-14, IMPQ-15, IMPQ-17, IMPQ-25, IMPQ-28, IMPQ-29 |
| Confidentiality | IMPQ-30 (RN-038: padrão de resposta, rubrica e âncoras ficam no servidor) |
| Schema change | IMPQ-31, IMPQ-32 (migration nas bases `kofi_test` e `kofi`; as tabelas de discursivas estavam vazias nas duas, conferido em 2026-12-24) |
| Failure / partial-failure states | IMPQ-07, IMPQ-16 |
| Idempotency / retry / duplicate handling | IMPQ-09, IMPQ-20 |
| Auth boundaries & rate limits | IMPQ-22; limite de taxa N/A because só Admins autenticados chamam as rotas |
| Concurrency / ordering | IMPQ-20 |
| Data lifecycle / expiry | IMPQ-21: o arquivo confirmado fica guardado na importação, sem prazo de remoção; a prévia não guarda nada |
| Observability | IMPQ-23, IMPQ-24 |
| External-dependency failure | N/A because o Bucket não é chamado (IMPQ-14 só confere o texto do caminho) |
| State-transition integrity | IMPQ-08 (nada é desativado nem apagado por ausência), IMPQ-10 (a versão só sobe com o gabarito) |

## Differences from the source

| Source shows | Product shows | Confirmed |
| --- | --- | --- |
| PRD 3.3 item 3: normalizar o TSV das inéditas (`CERTO → C`, `ID_Tronco → grupo_tronco`) na carga | O importador aceita um só formato; o TSV é convertido para o CSV antes, fora do sistema | y - Q1 |
| PRD 3.3 item 3: converter o texto `"A. ... B. ..."` das alternativas | O importador aceita só uma alternativa por linha começando por `A) `; a conversão é feita no arquivo | y - Q2 |
| PRD tabela `questoes`: `nivel` (enum `iniciante`, `avancado`); CSV traz `intermediario` | `intermediario` é gravado sem nível | y - Q4 |
| PRD REQ-036 e 3.1: as 447 discursivas ficam em `discursivas_questoes`; `questoes.tipo` só tem `certo_errado` e `multipla_escolha`; `gabarito` obrigatório | As discursivas são o tipo `discursiva` de `questoes`, sem gabarito, com `padrao_resposta` e as colunas do pacote; `discursivas_questoes` sai e `discursivas_submissoes` aponta para `questoes` (AD-016) | y - Q16, Q17, Q18, Q20, Q22 |
| PRD REQ-019 e roteiro: os 447 JSONs entram pelo importador da `019b` | Entram pelo CSV desta feature, convertidos fora do repositório; a `019b` fica só com os flashcards | y - Q17, Q1 |

## Sources

- `docs/engenharia/PRD_Kofi_CACD_v2.1.md` - REQ-018 (2 passos, lotes de 500 via `pg-boss`, até 20.000 linhas UTF-8, valores de `tipo`, `gabarito`, `classificacao`, `alternativas_me` opcional), tabela `questoes` e `questao_assuntos` (3.1), diretrizes do seeder (3.3: UPSERT por `(concurso_id, codigo)`, BOM, normalização), inventário da carga itens 2 e 7, RN-023 (retificação), ADR-24.
- `docs/engenharia/roteiro-onda-1.md` - escopo da `018a`: importador de 2 passos em lotes de 500, imagens no Bucket.
- `.specs/features/req-017a-arvore-carga-edital/spec.md` - fluxo do importador com prévia, job, status e acompanhamento.
- Arquivos da carga editorial (fora do repositório): `04_Banco_Questoes_Oficiais_14224/questoes_kofi_certo_errado_13449_v2.csv` (29 colunas, 13.449 linhas, 22,7 MB), `questoes_kofi_multipla_escolha_775_v2.csv` (30 colunas, 775 linhas, alternativas em formatos misturados, 2 vazias), `08_.../BANCO_2082_INEDITAS_OFICIAL.tsv` (14 colunas, 2.082 linhas), `06_Discursivas_2aFase_447/Pacotes_JSON/` (447 JSONs, cada um com 5 âncoras com texto, a âncora 1 com 100% da nota de conteúdo, rubrica com ao menos um quesito; 9 disciplinas e 14 tipos de tarefa) e `Espelhos_MD/` (o mesmo conteúdo em Markdown); todos os códigos de `assuntos_codigos` são subtópicos do Raio X gravado na `kofi` (conferido em 2026-12-24, só leitura).
- `packages/db/prisma/schema.prisma` - tabelas `questoes`, `questao_assuntos`, `importacoes` e enums atuais.
