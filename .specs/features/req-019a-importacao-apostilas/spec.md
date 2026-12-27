# req-019a-importacao-apostilas Specification

**Approved**: 2026-12-27 - user: "ok, aprovado" (à pergunta "Você aprova a spec revista e estas 7 partes da req-019a? A aprovação autoriza commits locais na `main`, sem push: um commit dos documentos antes da S1 e depois um por parte."; reaberta pela revisão do plano, Q16 e Q17); a aprovação anterior foi "ok, aprovado" (à pergunta "Você aprova a spec da req-019a, com o Design e as Tasks como próximos passos?")

## Problem Statement

As 720 apostilas do Livro Vivo (360 da trilha iniciante e 360 da avançada, uma de cada por subtópico) estão em arquivos Markdown fora do sistema, e a tabela `conteudos` está vazia. Sem elas, o leitor (`007b`), o Raio-X (`007a`) e o cronograma (`004a`) não têm o que mostrar. O Admin precisa carregá-las em lote, com prévia, e manter cada uma depois: criar, corrigir, arquivar e excluir.

## Goals

- [ ] O Admin carrega as 720 apostilas em `/admin/conteudos`, em levas de até 25 MB, com prévia antes de gravar, e cada uma fica ligada ao seu subtópico e à sua trilha.
- [ ] Reimportar as mesmas apostilas não muda nada; reimportar um arquivo corrigido atualiza só aquela apostila e soma 1 à versão.
- [ ] O Admin lista, cria, edita e exclui apostilas, e cada ação fica na auditoria.

## Out of Scope

| Feature | Reason |
| --- | --- |
| Leitor do aluno, troca de trilha, conclusão de leitura, sanitização do Markdown na tela e fingerprint | `007b` (REQ-007, ADR-12) |
| Cota de 8 apostilas do Free e qual apostila ele pode ver | `007b` e `029`: o Free escolhe qualquer apostila e vê 8 (Q10); nada disso é gravado aqui |
| Marcar ou editar `amostra_free` | Q10: a cota do Free não usa um conjunto fixo; a coluna fica com o padrão `false` |
| Flashcards, dossiês de Atualidades | `019b`, `019c` |
| Vídeo e `midias` (HLS) | Onda 2 |
| Uma apostila ligada a vários subtópicos | Cada arquivo da carga é de um único subtópico; o vínculo é esse um |
| Trocar o subtópico, a trilha ou o código de uma apostila existente | Q13: a edição muda título, duração, status e Markdown |
| Imagens dentro das apostilas | Os 720 arquivos não têm imagem; o Markdown é guardado como texto |

---

## Must never

| # | Must never | Criterion |
| --- | --- | --- |
| N1 | Aluno ou visitante sem sessão listar, criar, editar, excluir ou importar apostilas (Q12) | CONTEUDO-22 |
| N2 | Uma apostila gravada sem vínculo com o subtópico dela, ou com o vínculo errado (Q12) | CONTEUDO-09 |
| N3 | Gravar apostila de um arquivo recusado na prévia, ou a prévia gravar algo (Q12) | CONTEUDO-01, CONTEUDO-02 |
| N4 | Excluir uma apostila e com ela as marcações de leitura dos alunos (Q8) | CONTEUDO-20 |

## External behavior

None - a importação, o job e o CRUD usam só o Postgres e o `pg-boss` do próprio sistema; nenhum serviço de terceiros é chamado.

## Assumptions & Open Questions

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Contagem de palavras da duração (Q3) | Palavras são os trechos separados por espaço em branco no Markdown inteiro, título incluído; duração = palavras ÷ 200, arredondada para cima ao múltiplo de 5, com mínimo de 5 minutos | A resposta Q3 fixa 200 palavras por minuto e múltiplos de 5; a separação por espaço é a contagem mais simples e estável, e o mínimo evita duração 0 | y - Q3 |
| Trilha pelo nome do arquivo (Q1) | `Apostila_Iniciante_Kofi_` é a trilha `iniciante`; `Apostila_Canonica_Kofi_` é a `avancado` | Os 360 arquivos de `Avancada\` da carga começam todos com `Apostila_Canonica_Kofi_` | y - Q1 |
| Apostila que está no banco e não vem no envio | Fica sem nenhuma alteração | Com levas de até 25 MB (Q9), cada envio traz só parte das 720 | y - Q9 |

**Open questions:** none - all resolved or logged above.

## Answers

- Q1 Como o Admin envia as 720 apostilas: "Vários .md de uma vez (Recommended)" - a opção dizia: seleciona ou arrasta vários .md de uma vez; a trilha e o subtópico saem do nome (`Apostila_Iniciante_Kofi_DI-1.A.md`, `Apostila_Canonica_Kofi_DI-1.A.md`); mesmo fluxo de 2 passos da `018a`: prévia, confirmação, job em pacotes - criteria CONTEUDO-01, CONTEUDO-03, CONTEUDO-08; Assumptions (trilha pelo nome)
- Q2 Título de cada apostila: "Primeiro título do arquivo" - a opção dizia: usa a primeira linha "# ..." do Markdown, como está - criterion CONTEUDO-09
- Q3 Duração estimada: "Pelas palavras (Recommended)" - a opção dizia: calcula pelo número de palavras do arquivo a 200 palavras por minuto, arredondado para cima em múltiplos de 5 - criteria CONTEUDO-09, CONTEUDO-18; Assumptions (contagem de palavras)
- Q4 O que entra além da importação: "CRUD completo" - a opção dizia: lista, criação manual, edição e exclusão de apostilas - criteria CONTEUDO-17, CONTEUDO-18, CONTEUDO-19, CONTEUDO-20
- Q5 As apostilas sem linha "# " (a pergunta falou em 6 avançadas que começam em "## 1. Ficha Cartográfica e Bússola Estratégica do Nó"; a contagem completa achou 7 arquivos sem "# " na primeira linha): "Recusar o arquivo (Recommended)" - a opção dizia: recusado na prévia com o motivo "Sem título (# ) na primeira linha"; o dono corrige e importa de novo - criterion CONTEUDO-05
- Q6 Código de cada apostila: "Subtópico + trilha (Recommended)" - a opção dizia: `DI-1.A-INICIANTE` e `DI-1.A-AVANCADO`; a reimportação acha a mesma apostila por esse código - criteria CONTEUDO-09, CONTEUDO-10
- Q7 Reimportação com Markdown diferente: "Atualiza e soma 1 à versão (Recommended)" - a opção dizia: troca título, Markdown e duração, soma 1 à `versao` e mantém status e `amostra_free` como estão no banco; arquivo igual não muda nada - criteria CONTEUDO-10, CONTEUDO-11
- Q8 Excluir apostila que algum aluno já marcou como lida: "Bloquear e sugerir arquivar (Recommended)" - a opção dizia: recusa a exclusão com "Apostila já lida por alunos. Arquive em vez de excluir."; sem leituras, exclui - criterion CONTEUDO-20
- Q9 Tamanho do envio (as 720 somam 71 MB): "Até 25 MB por envio (Recommended)" - a opção dizia: mantém o limite atual; o dono envia as 720 em 3 ou 4 levas, cada uma com prévia e job próprios - criteria CONTEUDO-07, CONTEUDO-12; Assumptions (apostila fora do envio)
- Q10 Quais apostilas ficam com `amostra_free`: "O usuário free pode escolher qualquer apostila, porém ele só podem visuzaliar 8. " - Out of Scope (cota do Free e `amostra_free`); Differences; AD-017
- Q11 O que o Admin informa na criação manual: "Subtópico, trilha e Markdown (Recommended)" - a opção dizia: escolhe o subtópico e a trilha e cola o Markdown; o código, o título (linha "# ") e a duração (pelas palavras) saem como na importação; recusa se já existe apostila daquele subtópico e trilha - criterion CONTEUDO-18
- Q12 O que nunca pode acontecer: "Aluno usar o CRUD (Recommended), Apostila sem subtópico (Recommended), Gravar com arquivo inválido (Recommended)" - criteria CONTEUDO-22, CONTEUDO-09, CONTEUDO-01, CONTEUDO-02 (Must never N1, N2, N3)
- Q13 O que a edição muda: "Título, duração, status, Markdown (Recommended)" - a opção dizia: muda esses quatro; trocar o Markdown soma 1 à versão e não recalcula a duração; subtópico, trilha e código não mudam - criterion CONTEUDO-19; Out of Scope
- Q14 Status da apostila importada ou criada: "Publicado (Recommended)" - criteria CONTEUDO-09, CONTEUDO-18
- Q15 Auditoria: "Sim, tudo (Recommended)" - a opção dizia: importação iniciada, concluída e falhou; apostila criada, editada e excluída; em nome do Admin, com o código - criterion CONTEUDO-23
- Q16 O que a edição recusa no Markdown (revisão do plano, R7): "Só o caractere nulo (Recommended)" - a opção dizia: recusa com "Caractere nulo no texto" (e "Arquivo fora do UTF-8" para texto corrompido); não exige a linha "# ", porque o título é um campo próprio na edição - criterion CONTEUDO-19
- Q17 Arquivo repetido no envio com o primeiro já recusado (revisão do plano, R8): "Segundo é gravado (Recommended)" - a opção dizia: a repetição só compara com os arquivos ainda aceitos; o primeiro sai recusado pelo motivo dele e o segundo, válido, é gravado - criterion CONTEUDO-06
- Q18 Título acima de 300 caracteres (na S6, o texto "Título com mais de 300 caracteres" esbarrou no CASCA-33, que proíbe número de 3 dígitos nas mensagens da tela): "PERMITA QUALQUER TAMANHO DE TÍTULO NA API E NA BASE DE DADOS E RESOLVA ESSA QUSTÃO" - a coluna `conteudos.titulo` passa a `text` (migration `9_titulo_apostila_sem_limite`, nas duas bases) e a recusa do título longo sai da importação, da criação e da edição - criteria CONTEUDO-06, CONTEUDO-18, CONTEUDO-19

## User Stories

### P1: Importar as apostilas em lote, com prévia ⭐ MVP

**User Story**: Como dono, quero enviar vários arquivos `.md` de uma vez, ver o que vai mudar e só então gravar, para carregar as 720 apostilas sem estragar as que já estão no banco.

**Why P1**: Sem as apostilas no banco, o leitor, o Raio-X e o cronograma não têm conteúdo.

**Acceptance Criteria**:

1. **CONTEUDO-01** WHEN um Admin escolhe o concurso e envia um ou mais arquivos `.md` em `/admin/conteudos` THEN the system SHALL mostrar a prévia com o número de apostilas novas, alteradas, iguais e recusadas, as novas e alteradas por trilha, e cada arquivo recusado com o nome e o motivo, sem gravar nada.
2. **CONTEUDO-02** WHEN um envio tem arquivos válidos e recusados e o Admin confirma THEN the system SHALL gravar só as apostilas dos arquivos válidos e guardar os recusados, com o nome e o motivo, no resultado da importação.
3. **CONTEUDO-03** IF o nome do arquivo não é `Apostila_Iniciante_Kofi_<código>.md` nem `Apostila_Canonica_Kofi_<código>.md` THEN the system SHALL recusar o arquivo com o motivo "Nome fora do padrão".
4. **CONTEUDO-04** IF o `<código>` do nome não é um subtópico (nível 3) do Raio X do concurso escolhido THEN the system SHALL recusar o arquivo com o motivo "Subtópico que não existe no Raio X do concurso".
5. **CONTEUDO-05** IF a primeira linha do arquivo, depois do BOM do UTF-8, não começa com "# " seguido de texto THEN the system SHALL recusar o arquivo com o motivo "Sem título (# ) na primeira linha".
6. **CONTEUDO-06** IF o arquivo não está em UTF-8, traz o caractere nulo (U+0000) ou repete o subtópico e a trilha de outro arquivo do mesmo envio THEN the system SHALL recusar o arquivo com o motivo "Arquivo fora do UTF-8", "Caractere nulo no texto" ou "Arquivo repetido no envio"; a repetição compara só com os arquivos do envio ainda não recusados e recusa do segundo aceito em diante; o título de qualquer tamanho é aceito (Q18).
7. **CONTEUDO-07** IF o envio não tem nenhum arquivo, traz um arquivo que não termina em `.md` ou soma mais de 25 MB THEN the system SHALL recusar o envio inteiro com o motivo e não gravar nada.
8. **CONTEUDO-08** WHEN o Admin confirma a prévia THEN the system SHALL criar a importação "Em andamento", gravar as apostilas num job do worker em pacotes, mostrar o andamento dos pacotes e terminar "Concluída" com as contagens de criadas, alteradas, mantidas e recusadas.
9. **CONTEUDO-09** WHEN uma apostila nova é gravada THEN the system SHALL guardá-la com o código `<subtópico>-INICIANTE` ou `<subtópico>-AVANCADO`, a trilha, o título igual ao texto da primeira linha sem o "# " e sem espaços nas pontas, o Markdown exato do arquivo sem o BOM, a duração calculada pelas palavras (Assumptions), o status `publicado`, a versão 1 e o vínculo com o subtópico do nome, e com nenhum outro.
10. **CONTEUDO-10** WHEN o envio traz uma apostila que já existe, com Markdown diferente THEN the system SHALL trocar o título, o Markdown e a duração, somar 1 à versão e manter o status, o `amostra_free` e o vínculo.
11. **CONTEUDO-11** WHEN o envio traz uma apostila que já existe, com o Markdown igual THEN the system SHALL não alterar nada nela, nem o `updated_at`, e contá-la como mantida.
12. **CONTEUDO-12** WHEN uma importação termina THEN the system SHALL deixar sem nenhuma alteração as apostilas do concurso que não vieram no envio.
13. **CONTEUDO-13** IF a gravação falha em qualquer pacote e as tentativas automáticas do job se esgotam THEN the system SHALL não deixar nenhuma apostila daquela importação gravada e mostrar a importação como "Falhou".
14. **CONTEUDO-14** IF já há uma importação de apostilas "Em andamento" no concurso e o Admin confirma outra THEN the system SHALL recusar a nova com 409 e a mensagem "Já existe uma importação de apostilas em andamento neste concurso." e não criar outra.
15. **CONTEUDO-15** WHEN o Admin volta a `/admin/conteudos` durante ou depois de uma importação THEN the system SHALL mostrar a última importação de apostilas do concurso com o status, os pacotes e as contagens.

**Independent Test**: Com o banco de teste e um Raio X mínimo, enviar três `.md` de amostra (um iniciante, um avançado e um sem "# "), ver a prévia, confirmar e conferir `conteudos` e `conteudo_assuntos`; enviar de novo e ver tudo mantido; trocar o texto de um e ver a versão 2.

---

### P1: Manter as apostilas pelo Admin ⭐ MVP

**User Story**: Como dono, quero listar, criar, editar e excluir apostilas, para corrigir um texto ou tirar uma apostila do ar sem refazer a carga.

**Why P1**: O roteiro pede "Importação e CRUD das 720 apostilas" (Q4).

**Acceptance Criteria**:

1. **CONTEUDO-16** WHEN um Admin abre `/admin/conteudos` com um concurso escolhido THEN the system SHALL listar as apostilas do concurso com código, título, trilha, status, duração e versão, em ordem de código, 50 por página, e, sem nenhuma, mostrar "Nenhuma apostila neste concurso.".
2. **CONTEUDO-17** WHEN o Admin filtra por trilha ou por status, ou busca por um trecho do código ou do título THEN the system SHALL listar só as apostilas que atendem a todos os filtros, com a busca sem diferença de maiúsculas e acentos.
3. **CONTEUDO-18** WHEN o Admin cria uma apostila escolhendo o subtópico, a trilha e colando o Markdown THEN the system SHALL gravá-la como a importação grava uma nova (CONTEUDO-09), com as recusas de CONTEUDO-05 e CONTEUDO-06, e, se já existe apostila daquele subtópico e trilha, recusar com "Já existe apostila deste subtópico nesta trilha.".
4. **CONTEUDO-19** WHEN o Admin edita uma apostila THEN the system SHALL gravar o título (não vazio, de qualquer tamanho, Q18), a duração (inteiro de 5 a 999 minutos), o status (rascunho, publicado ou arquivado) e o Markdown informados, somar 1 à versão só quando o Markdown muda e não recalcular a duração, e recusar o Markdown com o caractere nulo (U+0000) com "Caractere nulo no texto" e o corrompido com "Arquivo fora do UTF-8", sem gravar nada.
5. **CONTEUDO-20** WHEN o Admin confirma a exclusão de uma apostila THEN the system SHALL excluí-la com o vínculo ao subtópico, e, se algum aluno já marcou a leitura dela, recusar com "Apostila já lida por alunos. Arquive em vez de excluir." e não excluir nada.
6. **CONTEUDO-21** WHEN o Admin pede para excluir uma apostila THEN the system SHALL pedir confirmação com o código e o título antes de excluir.

**Independent Test**: Criar uma apostila à mão, editar o Markdown e ver a versão 2, arquivá-la, tentar excluí-la com uma leitura de aluno gravada e ver a recusa, apagar a leitura e excluir.

---

### P1: Só o Admin, com tudo na auditoria ⭐ MVP

**User Story**: Como dono, quero que só um Admin mexa nas apostilas e que cada carga e cada mudança fiquem registradas.

**Why P1**: Apostila é o conteúdo pago principal (REQ-007); quem muda precisa ficar registrado.

**Acceptance Criteria**:

1. **CONTEUDO-22** IF um aluno ou um visitante sem sessão abre `/admin/conteudos` ou chama a API de lista, criação, edição, exclusão, prévia, confirmação ou última importação de apostilas THEN the system SHALL negar o acesso como as demais telas e rotas do Admin (página: volta para `/admin/entrar` ou `/inicio`; API: 401 sem sessão, 403 para aluno) e não ler nem gravar nada.
2. **CONTEUDO-23** WHEN uma importação de apostilas é confirmada, termina "Concluída" ou "Falhou", ou uma apostila é criada, editada ou excluída THEN the system SHALL gravar na auditoria, em nome do Admin, a ação `conteudos.importacao_iniciada`, `conteudos.importacao_concluida` (com as contagens), `conteudos.importacao_falhou`, `conteudos.criado`, `conteudos.editado` ou `conteudos.excluido` (com o código), mostradas em `/admin/auditoria` como "Importação de apostilas iniciada", "Importação de apostilas concluída", "Importação de apostilas falhou", "Apostila criada", "Apostila editada" e "Apostila excluída".
3. **CONTEUDO-24** WHEN um Admin entra no painel THEN the system SHALL mostrar "Conteúdos" no menu lateral como item disponível, levando a `/admin/conteudos`.

**Independent Test**: Chamar as rotas com sessão de aluno e sem sessão (403 e 401); importar, criar, editar e excluir e conferir as linhas de auditoria.

---

## Implicit dimensions

| Dimension | Covered by |
| --- | --- |
| Input validation & bounds | CONTEUDO-03 a CONTEUDO-07, CONTEUDO-19 |
| Failure / partial-failure states | CONTEUDO-02, CONTEUDO-13 |
| Idempotency / retry / duplicate handling | CONTEUDO-06, CONTEUDO-11, CONTEUDO-14 |
| Auth boundaries & rate limits | CONTEUDO-22; limite de taxa N/A because só Admins autenticados chamam as rotas |
| Concurrency / ordering | CONTEUDO-14 |
| Data lifecycle / expiry | CONTEUDO-20 (arquivar no lugar de excluir o que já foi lido) |
| Observability | CONTEUDO-23 |
| External-dependency failure | N/A because nenhum serviço de terceiros é chamado |
| State-transition integrity | CONTEUDO-08, CONTEUDO-13, CONTEUDO-19 (status rascunho, publicado e arquivado livres entre si) |
| Schema change | N/A because `conteudos` e `conteudo_assuntos` já existem com as colunas usadas |

## Differences from the source

| Source shows | Product shows | Confirmed |
| --- | --- | --- |
| PRD 1.2 e roteiro (pergunta 14): o Free abre 8 apostilas integrais fixas, marcadas com `amostra_free` | O Free escolhe qualquer apostila e vê 8; esta feature não marca nem edita `amostra_free`, e a cota fica para a `007b` | y - Q10, AD-017 |

## Sources

- `docs/engenharia/PRD_Kofi_CACD_v2.1.md` - REQ-019 (CRUD e importação em lote das 720 apostilas Markdown, `corpo_md`, `trilha`, vínculos com subtópicos), REQ-007 (Livro Vivo a partir de `conteudos.corpo_md`), tabela `conteudos` (3.1), diretriz 3.3.1 (UPSERT por `(concurso_id, codigo)`, sem `TRUNCATE`), inventário da carga item 3.
- `docs/engenharia/roteiro-onda-1.md` - `req-019a-importacao-apostilas`: "Importação e CRUD das 720 apostilas", depende da `017a`; pergunta 14 (cota de 8 apostilas).
- `.specs/features/req-018a-importacao-questoes/spec.md` - fluxo do importador comum (prévia, confirmação, job, acompanhamento, falha, concorrência, auditoria), que esta feature reusa.
- `Seed_Producao_Kofi_PostgreSQL\03_Apostilas_Livro_Vivo_720\` (fora do repositório) - 720 `.md` em UTF-8, 360 por trilha com os mesmos códigos, todos subtópicos de nível 3 do CACD na `kofi` (conferido em 2026-12-27); 29 dos 389 subtópicos sem apostila; 7 arquivos sem linha "# ".
