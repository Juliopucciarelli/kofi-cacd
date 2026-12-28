# req-019d-admin-importacao-modal-e-filtros Specification

**Approved**: 2026-12-27 - user: "Aprovo" (à pergunta "Você aprova a spec da req-019d (ADMIMP-01 a ADMIMP-18, em .specs/features/req-019d-admin-importacao-modal-e-filtros/spec.md), com Design e Tasks como próximos passos?")

## Problem Statement

Em `/admin/conteudos`, `/admin/questoes` e `/admin/raiox` o importador ocupa a página: o concurso é escolhido dentro dele, e a lista de apostilas fica abaixo da importação. No dia a dia o Admin consulta e corrige mais do que importa. Na criação manual de apostila, o select de subtópicos traz os 389 do Raio X de uma vez, sem como restringir por frente, e a lista de apostilas não filtra por frente.

## Goals

- [ ] Nas três páginas, o conteúdo principal (a lista de apostilas, os totais de questões e os do Raio X) abre primeiro, e a importação fica num modal aberto pelo botão "Importar", padrão do Admin no design system.
- [ ] O Admin acha o subtópico da apostila nova pela frente e pelo texto, com no máximo 20 sugestões por vez.
- [ ] O Admin filtra a lista de apostilas por frente.

## Out of Scope

| Feature | Reason |
| --- | --- |
| Lista de questões e lista do Raio X | As páginas de Questões e Raio X seguem com os totais como conteúdo principal; listas e CRUD são da `018b` e da `017b` |
| Mudar as regras da importação (prévia, recusas, job, pacotes, 409, auditoria) | Ficam como nas `017a`, `018a` e `019a`; só o lugar da tela muda |
| Filtro por item (nível 2) na lista e no cadastro | O pedido fala só da frente |
| Trocar o subtópico de uma apostila existente | Q13 da `019a`: a edição não muda subtópico |
| Modal para "Nova apostila" | O cadastro segue em página própria (`/admin/conteudos/nova`) |

---

## Must never

| # | Must never | Criterion |
| --- | --- | --- |
| N1 | Aluno ou visitante sem sessão ler subtópicos pela busca da autossugestão | ADMIMP-14 |
| N2 | Fechar o modal cancelar, repetir ou esconder para sempre uma importação já confirmada | ADMIMP-04 |
| N3 | A apostila criada ficar ligada a um subtópico que não é o escolhido, ou que não é do concurso | ADMIMP-12 |

## External behavior

None - as telas, a busca de subtópicos e o filtro usam só o Postgres do próprio sistema; nenhum serviço de terceiros é chamado.

## Assumptions & Open Questions

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Testes antigos ajustados (Q8) | Não rodam nos gates das partes; rodam no `check_proofs.py` final e com o dono | Pedido do dono | y - Q10 |
| Revisão do plano a frio | Uma rodada, por sub-agente novo, antes das Tasks | A AD-018 tirou só o Verifier | y - Q11 |

**Open questions:** none - all resolved or logged above.

## Answers

- Q1 Onde fica o acompanhamento da última importação com o modal: "Faixa na página + modal (Recommended)" - a opção dizia: na página, acima da lista, uma faixa curta com o status da última importação; o detalhe completo fica no modal "Importar"; dá para fechar o modal e seguir vendo o andamento - criteria ADMIMP-03, ADMIMP-04
- Q2 Os "primeiros 20 por vez" da autossugestão: "20 primeiros, digitar refina (Recommended)" - a opção dizia: a lista sugere os 20 primeiros que casam com o texto digitado e com a frente escolhida; para achar outro, o Admin digita mais; a busca roda no servidor - criteria ADMIMP-10, ADMIMP-11
- Q3 Onde fica a escolha do concurso: "No topo e tambem dentro do modal." - criteria ADMIMP-01, ADMIMP-02, ADMIMP-05; Assumptions (troca no modal)
- Q4 Tamanho do modal de importação: "lg, 720px (Recommended)" - a opção dizia: o tamanho maior do design system; cabe a tabela de recusados; abaixo de md ocupa a tela toda - criterion ADMIMP-02; Differences
- Q5 O que nunca pode acontecer: "Vínculo errado (Recommended), Fechar perder a importação (Recommended), Aluno ler subtópicos (Recommended)" - criteria ADMIMP-12, ADMIMP-04, ADMIMP-14 (Must never N3, N2, N1)
- Q6 Trocar o concurso dentro do modal: "Página troca junto (Recommended)" - a opção dizia: a página passa para o concurso novo (URL com `?concurso=`), e a lista, a faixa e os totais mudam junto; página e modal nunca ficam em concursos diferentes - criterion ADMIMP-17
- Q7 Fechar o modal com arquivo escolhido ou prévia, sem confirmar: "Pede confirmação (Recommended)" - a opção dizia: pergunta "Descartar a importação?"; confirmado, fecha sem gravar nada - criterion ADMIMP-18
- Q8 Testes que conferem o importador na página (CONTEUDO-01, ARVORE-01, IMPQ-01 e outros de página e do acompanhamento): "Pode ajustar, mas não precisa rodar eles agora. Eu mesmo vou rodar depois que tudo estiver pronto" - os testes passam a abrir o modal antes de conferir, sem perder asserção; criteria CONTEUDO-01, ARVORE-01, IMPQ-01 (das features de origem); a forma de rodar fica em tasks.md
- Q9 Frente da URL que não é do concurso escolhido: "Ignora a frente (Recommended)" - a opção dizia: lista sem o filtro de frente, como a busca de 1 letra, que é ignorada - criterion ADMIMP-16
- Q10 Quais testes rodam nas partes: "Isso (Recommended)" - a opção dizia: os testes novos rodam no gate de cada parte; os antigos ajustados só no fim, pelo dono (e no `check_proofs.py` final) - Assumptions (testes antigos)
- Q11 Revisão do plano a frio: "Manter (Recommended)" - a opção dizia: uma rodada, antes das Tasks - Assumptions (revisão do plano)

## User Stories

### P1: Lista como página principal e importação em modal ⭐ MVP

**User Story**: Como Admin, quero abrir Conteúdos e ver as apostilas na hora, e importar só quando preciso, num modal, para não rolar a página passando pelo importador.

**Why P1**: É o pedido central: "Faça com que a lista de apostilas seja a página principal e a importação abra em um modal".

**Acceptance Criteria**:

1. **ADMIMP-01** WHEN um Admin abre `/admin/conteudos` THEN the system SHALL mostrar o título "Conteúdos" com os botões "Importar" (secundário) à esquerda de "Nova apostila" (primário), o campo "Concurso" no topo, a faixa da última importação (ADMIMP-03) e a lista de apostilas, sem o campo de arquivos nem "Ver prévia" na página.
2. **ADMIMP-02** WHEN o Admin usa "Importar" THEN the system SHALL abrir o modal "Importar apostilas", de 720px (tela toda abaixo de `md`), com o campo "Concurso" já com o concurso da página, o campo "Arquivos .md das apostilas", "Ver prévia", a prévia, "Confirmar importação" e o acompanhamento completo da última importação (status, data, quem confirmou, pacotes e contagens), com as mesmas regras de CONTEUDO-01 a CONTEUDO-15.
3. **ADMIMP-03** WHEN o concurso da página tem uma importação de apostilas THEN the system SHALL mostrar acima da lista uma faixa com o status da última ("Em andamento", "Concluída" ou "Falhou") e a data, e, em andamento, "<n> de <total> pacotes processados", relida a cada 2 s até sair de "Em andamento", com o modal aberto ou fechado; sem nenhuma importação, a faixa não aparece.
4. **ADMIMP-04** WHEN o Admin fecha o modal (X, Esc ou clique fora) depois de confirmar THEN the system SHALL manter a importação rodando, seguir mostrando o andamento na faixa e, ao reabrir "Importar", mostrar o acompanhamento dela.
5. **ADMIMP-05** WHEN o Admin troca o campo "Concurso" do topo THEN the system SHALL recarregar a página com `?concurso=<id>` e mostrar a lista, a faixa e o "Nova apostila" do concurso novo.
6. **ADMIMP-06** WHEN a importação aberta na página sai de "Em andamento" THEN the system SHALL recarregar a lista de apostilas da página com o resultado.
7. **ADMIMP-17** WHEN o Admin troca o campo "Concurso" dentro do modal THEN the system SHALL levar a página para `?concurso=<id>`, com a lista, a faixa e os totais do concurso novo, e manter o modal aberto nesse concurso.
8. **ADMIMP-18** IF o Admin fecha o modal (X, Esc ou clique fora) com arquivo escolhido ou prévia à mostra, sem ter confirmado THEN the system SHALL perguntar "Descartar a importação?" e só fechar se ele confirmar, sem gravar nada; "Cancelar" volta ao modal como estava.

**Independent Test**: Abrir `/admin/conteudos`, ver a lista sem o importador, abrir "Importar", ver a prévia de um `.md`, confirmar, fechar o modal e ver a faixa "Em andamento" até "Concluída" e a apostila nova na lista.

---

### P1: O mesmo padrão em Questões e Raio X ⭐ MVP

**User Story**: Como Admin, quero que Questões e Raio X funcionem como Conteúdos, para importar sempre do mesmo jeito.

**Why P1**: O pedido: "Adote o padrão de importação no design system do Admin e já implemente nas paginas Questões e Raio X".

**Acceptance Criteria**:

1. **ADMIMP-07** WHEN um Admin abre `/admin/questoes` THEN the system SHALL mostrar o título "Questões" com o botão "Importar" (secundário), o campo "Concurso" no topo, a faixa da última importação de questões e os totais por tipo, e, ao usar "Importar", o modal "Importar questões" de 720px com o concurso, o campo "CSV de questões" e o fluxo e o acompanhamento de IMPQ-01 a IMPQ-19.
2. **ADMIMP-08** WHEN um Admin abre `/admin/raiox` THEN the system SHALL mostrar o título "Raio X" com o botão "Importar" (secundário), o campo "Concurso" no topo, a faixa da última importação do Raio X e os totais de frentes, itens e subtópicos, e, ao usar "Importar", o modal "Importar Raio X" de 720px com o concurso, o campo "CSV do Raio X" e o fluxo e o acompanhamento de ARVORE-01 a ARVORE-26.
3. **ADMIMP-09** WHEN uma importação de questões ou do Raio X sai de "Em andamento" THEN the system SHALL recarregar os totais da página com o resultado.

**Independent Test**: Em `/admin/raiox`, abrir "Importar", importar o CSV de amostra, fechar o modal e ver a faixa e os totais mudarem; o mesmo em `/admin/questoes`.

---

### P1: Achar o subtópico pela frente e pelo texto ⭐ MVP

**User Story**: Como Admin, quero filtrar os subtópicos pela frente e digitar parte do código ou do nome, para escolher o subtópico da apostila nova sem rolar 389 opções.

**Why P1**: O pedido: "permita filtrar o subtítulo por frente (sem pai) e deixe o select dos subtópicos com autosugestão, exibindo sempre os primeiros 20 por vez".

**Acceptance Criteria**:

1. **ADMIMP-10** WHEN o Admin abre "Nova apostila" THEN the system SHALL mostrar o campo "Frente", com "Todas as frentes" e as frentes do Raio X do concurso (os assuntos sem pai, nível 1), em ordem de código, e o campo "Subtópico" com autossugestão.
2. **ADMIMP-11** WHEN o Admin foca o campo "Subtópico" ou digita nele THEN the system SHALL sugerir, buscando no servidor, no máximo 20 subtópicos (nível 3) do concurso, em ordem de código, como "<código> · <nome>", só os da frente escolhida (ou de todas) e só os que têm o texto digitado no código ou no nome, sem diferença de maiúsculas e acentos; sem texto, os 20 primeiros; sem nenhum, "Nenhum subtópico encontrado.".
3. **ADMIMP-12** WHEN o Admin escolhe uma sugestão (clique, ou setas e Enter) e salva THEN the system SHALL criar a apostila ligada a esse subtópico, com as regras de CONTEUDO-18.
4. **ADMIMP-13** WHEN o Admin troca a frente e o subtópico escolhido não é dessa frente THEN the system SHALL limpar o subtópico escolhido.
5. **ADMIMP-14** IF um aluno ou um visitante sem sessão chama a busca de subtópicos THEN the system SHALL responder 403 ou 401, como as demais rotas do Admin, e não ler nada.

**Independent Test**: Num concurso com duas frentes e 30 subtópicos, abrir "Nova apostila", ver 20 sugestões, escolher uma frente e ver só os dela, digitar parte de um nome sem acento e escolher com o teclado; salvar e conferir o vínculo.

---

### P2: Filtrar as apostilas por frente

**User Story**: Como Admin, quero filtrar a lista de apostilas por frente, para revisar as apostilas de uma frente de cada vez.

**Why P2**: O pedido: "Permita filtrar as apostilas por frente".

**Acceptance Criteria**:

1. **ADMIMP-15** WHEN o Admin escolhe uma frente no filtro "Frente" da lista THEN the system SHALL listar só as apostilas cujo subtópico está sob essa frente, junto com os filtros de trilha, status e busca, voltando à primeira página, com a frente na URL (`frente=<id>`), o filtro ativo removível e "Limpar filtros" tirando-o com os demais.
2. **ADMIMP-16** IF a frente da URL não é uma frente do concurso escolhido THEN the system SHALL ignorá-la e listar sem o filtro de frente.

**Independent Test**: Num concurso com duas frentes e apostilas nas duas, escolher uma frente e ver só as dela, com a contagem; combinar com a trilha; remover o filtro.

---

## Implicit dimensions

| Dimension | Covered by |
| --- | --- |
| Input validation & bounds | ADMIMP-11 (máximo de 20, texto sem diferença de acentos), ADMIMP-16 |
| Failure / partial-failure states | ADMIMP-04; as falhas da importação seguem as das `017a`, `018a` e `019a` |
| Idempotency / retry / duplicate handling | N/A because nada novo é gravado; a criação segue CONTEUDO-18 |
| Auth boundaries & rate limits | ADMIMP-14; as páginas seguem CONTEUDO-22, IMPQ-22 e ARVORE-22 |
| Concurrency / ordering | ADMIMP-04 (a importação segue com o modal fechado); o 409 segue CONTEUDO-14 |
| Data lifecycle / expiry | N/A because nada é apagado nem expira |
| Observability | N/A because nenhuma ação nova grava; a auditoria segue a da `019a` |
| External-dependency failure | N/A because nenhum serviço de terceiros é chamado |
| State-transition integrity | ADMIMP-03, ADMIMP-06, ADMIMP-09 |

## Differences from the source

| Source shows | Product shows | Confirmed |
| --- | --- | --- |
| `front-componentes-e-layout.md` §5: `Modal` só para tarefa curta, de até 5 campos; fluxo em etapas vai para página própria; o `lg` (720px) é do Destravamento | A importação do Admin (escolher, prévia, confirmar, acompanhar) abre num `Modal` `lg`; o padrão entra no design system | y - Q4 e o pedido: "a importação abra em um modal" |

## Sources

- Pedido do dono em 2026-12-27: "No cadastro manual, permita filtrar o subtítulo por frente (sem pai) e deixe o select dos subtópicos com autosugestão, exibindo sempre os primeiros 20 por vez. / Permita filtrar as apostilas por frente. / Faça com que a lista de apostilas seja a página principal e a importação abra em um modal, com acesso via botão secundário \"Importar\", do lado esquerdo do botão \"nova apostila\". / Adote o padrão de importação no design system do Admin e já implemente nas paginas Questões e Raio X."
- `.specs/features/req-019a-importacao-apostilas/spec.md`, `req-018a-importacao-questoes/spec.md`, `req-017a-arvore-carga-edital/spec.md` - as regras da importação, que não mudam.
- `.agents/skills/kofi-cacd/references/front-componentes-e-layout.md` §5 (modais) e `front-formularios-e-buscas.md` (seleção com busca para listas do banco).
