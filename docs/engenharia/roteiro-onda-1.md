# Roteiro da Onda 1 (P0 e P1)

> **Status:** divisão aprovada pelo Dev A em 21/12/2026, com as features Complex todas com ele. A fundação está liberada.
> **Base:** `docs/engenharia/PRD_Kofi_CACD_v2.1.md`, skill `kofi-cacd` e tabela de auto-sizing da `tlc-spec-driven`.
> A tabela de `colaboracao.md` já está preenchida com esta divisão.

## 1. Visão geral

- O P0 tem **57 features** (12 Complex, 35 Large, 10 Medium). O P1 tem 5.
- Do P0, o Dev A fica com 24 e o Dev B com 33. O Dev A tem menos features, mas todas as Complex.
- **O prazo é o maior risco.** De 21/12 a 15/01 são 25 dias corridos, com Natal e Ano-Novo no meio, para 57 features. Cada uma tem aprovação de spec, aprovação de tasks, verificação independente e PR. Vale decidir agora o que sai primeiro se o prazo apertar (pergunta 6).
- **Os dois modelos Gemini que a PRD exige foram desligados em 01/12/2026** (pergunta 7).
- **Nenhuma pergunta trava mais a fundação.** As perguntas em aberto travam features específicas (seção 5.2).

### Convenções

- As features seguem `req-<nnn>[letra]-<slug>`. Nas colunas "Depende de" e nas filas, aparece só o código (`011b`).
- Três features não têm REQ na PRD e usam o número `000`: fundação, casca e prontidão de lançamento. Prefixos de critério propostos: `BASE`, `CASCA` e `PRONT`. É uma extensão do padrão da `kofi-cacd` e precisa do aceite de vocês.
- A landing também não tem REQ (a PRD só a cita na lacuna L2). Ela entra em `028a`, junto do FAQ estático.
- **"+ D"** significa que a fase Discuss é obrigatória, pelos mínimos da `kofi-cacd` (`processo-tlc.md` §1). Em Complex, ela já faz parte.
- Os tamanhos seguem a tabela da tlc 5.1.0. Nela, Medium vale para até 3 slices: se a lista de slices passar disso, a feature vira Large. O Discuss também entra em qualquer feature com dados persistidos, login, chamadas externas ou concorrência, mesmo sem o "+ D".
- RN e NFR listam o que a feature precisa **provar**. NFR-002, 006, 009, 011, 013 e 015 valem para todo código novo, mesmo quando não aparecem na linha.

## 2. Features

### 2.1. Fundação e lançamento

| Feature | Entrega | REQ | RN | NFR | Tamanho | Depende de | Dono |
|---|---|---|---|---|---|---|---|
| `req-000a-fundacao` | Monorepo, `packages/*`, Prisma ligado à base `kofi`, migration de linha de base, Better Auth (tabelas, sessão, provedores), `rotaAluno`/`rotaAdmin`, `ErroDominio`, `configuracoes`, `eventos_produto`, worker pg-boss, pino/Sentry, banco de teste, CI | (sem REQ) | 022 | 006, 008, 011, 012, 013 | Large + D | — | A |
| `req-000b-casca-e-design-system` | Tokens, `CascaAplicacao` (aluno e Admin) com o menu completo, `useFeedback`, `Aviso`, estados vazio/erro, `apiCliente`, PWA instalável | (sem REQ) | — | 009, 010, 013, 015 | Medium | 000a | B |
| `req-028a-landing-legal-faq` | Landing do protótipo, Termos, Privacidade, Reembolso e FAQ estático | 28 (parte P0) | — | 001, 010 | Medium | 000b | B |
| `req-000c-prontidao-lancamento` | k6, Lighthouse, e2e dos fluxos críticos, backup e restauração, monitor, SPF/DKIM/DMARC, conferência dos eventos do Dia 1 | (sem REQ) | — | 001, 002, 003, 004, 005, 009, 010, 011, 018 | Large + D | 006, 009, 010c, 011c, 036b | A |

### 2.2. Acesso, contas e Admin

| Feature | Entrega | REQ | RN | NFR | Tamanho | Depende de | Dono |
|---|---|---|---|---|---|---|---|
| `req-029-controle-acesso` | `podeAcessar` com a matriz inteira, cotas em `consumo_free` com lock, registro de `ponto_bloqueio` | 29 | 001, 002, 004, 006, 020, 022, 029, 030, 031 | 006, 012 | Large + D | 000a | A |
| `req-015-auth-admin` | Login `/admin`, bloqueio, expiração, convite por e-mail (cria o cliente de e-mail), auditoria | 15 | — | 006, 018 | Large + D | 000b | A |
| `req-001-login-google-lgpd` | Login Google, aceite registrado, limite de 2 sessões com aviso | 1 | — | 006, 008, 017 | Large + D | 000b, 028a | A |
| `req-002-boas-vindas` | Modal com vídeo, exibido uma única vez | 2 | — | — | Medium | 001 | B |
| `req-022a-alunos-e-cortesias` | Busca, ficha do aluno, cortesia auditada | 22 (alunos) | 021 | — | Large + D | 012a | B |
| `req-022b-pedidos-lgpd` | Solicitação do aluno, exportação, exclusão em cascata, retenção fiscal | 22 (LGPD) | 020 | 008 | Large + D | 022a | B |
| `req-026-configuracoes-gerais` | Tela dos parâmetros globais e por concurso, auditados | 26 | 001, 009, 037, 039 | — | Large + D | 015, 029 | B |
| `req-016-multi-concurso` | CRUD de concursos e escopo por `concurso_id` | 16 | 022 | — | Medium | 015 | B |
| `req-027-bancas-e-editais` | CRUD, `proxima_prova`, vínculo com subtópicos | 27 | 036 | — | Medium | 016 | B |
| `req-031-feriados` | Importação anual com prévia e edição manual | 31 | 035 | — | Medium | 015 | B |

### 2.3. Conteúdo e carga

| Feature | Entrega | REQ | RN | NFR | Tamanho | Depende de | Dono |
|---|---|---|---|---|---|---|---|
| `req-017a-arvore-carga-edital` | Importador CSV com prévia (base dos demais importadores), `vw_atlas`, faixas A a D | 17 (carga) | 022 | — | Large | 015 | B |
| `req-017b-arvore-edicao-admin` | CRUD, arrastar e soltar, edição em massa, exportação | 17 (edição) | 010 | — | Large | 017a | B |
| `req-018a-importacao-questoes` | Importador de 2 passos em lotes de 500, imagens no Bucket | 18 (importação) | 011 | — | Large | 017a | B |
| `req-018b-gestao-e-retificacao-questoes` | Edição, anulação, triagem de reportes, recálculo por retificação de gabarito | 18 (gestão) | 023, 026 | — | Large + D | 010b, 010c | B |
| `req-019a-importacao-apostilas` | Importação e CRUD das 720 apostilas | 19 (apostilas) | — | — | Large | 017a | B |
| `req-019b-importacao-flashcards-discursivas` | Importação dos 6.480 cartões e dos 447 JSONs | 19 (flashcards e discursivas) | — | — | Large | 017a | B |
| `req-019c-gestao-atualidades` | Importação, edição e publicação de dossiês | 19 e 34 (Admin) | — | — | Large | 017a | B |

### 2.4. Estudo

| Feature | Entrega | REQ | RN | NFR | Tamanho | Depende de | Dono |
|---|---|---|---|---|---|---|---|
| `req-005-base-conhecimento` | `alterarConhecimento` com propagação pai/filhos, transação e eventos | 5 | 010 | 002, 012 | Large | 001, 017a | B |
| `req-006-resolucao-questoes` | Responder C/E e ME, gabarito só depois do `POST`, cota Free, entrada no Caderno de Erros, reporte | 6 | 001, 026, 029, 030 | 002, 006, 007, 009 | Large + D | 005, 011a, 018a | B |
| `req-007a-raiox-edital` | Árvore, busca, filtro, gaveta de 3 abas, bibliografia, incidência | 7 (Raio-X e bibliografias) | 002 | 001, 002, 009 | Large | 005 | B |
| `req-007b-livro-vivo` | Leitor, troca de trilha, conclusão de leitura, cota de 8, fingerprint | 7 (leitor) | 001, 029, 030, 042 | 001, 007 | Large + D | 007a, 011a, 019a | B |
| `req-008-treino-livre` | 3 caminhos, 2 filtros de veterano, baterias de 10/20/30/50 | 8 | 006, 011, 026, 030 | 002, 007 | Large + D | 004a, 006 | B |
| `req-032a-meu-caderno` | Notas, grifos com âncora visual, filtros e busca | 32 (Meu Caderno) | 002, 020 | — | Medium | 006, 007b | B |
| `req-032b-caderno-erros` | Fila de pendentes, Bateria de Revanche, superado | 32 (Caderno de Erros) | 002, 005, 020 | — | Large + D | 006 | B |
| `req-033-flashcards-fsrs` | FSRS puro, revisão por subtópico e fila global de vencidas | 33 | 001, 006 | 012 | Large + D | 005, 011a, 019b | B |
| `req-034-atualidades` | Lista, filtros, leitura do dossiê, 1 amostra Free | 34 (aluno) | 001, 006 | — | Large + D | 011a, 019c, 032a | B |
| `req-021-alertas-admin` | CRUD, vínculo em lote, disparo | 21 | — | — | Medium | 018a | B |
| `req-014-alertas-aluno` | Banners na questão, na apostila e no Raio-X; sineta | 14 | — | — | Medium | 006, 007b, 021 | B |

### 2.5. Cronograma e Tela Inicial

| Feature | Entrega | REQ | RN | NFR | Tamanho | Depende de | Dono |
|---|---|---|---|---|---|---|---|
| `req-004a-cronograma-assistente` | Assistente de 5 etapas, cálculo puro, prévia, gravação e "Ficou de fora" | 4 (assistente e motor) | 009, 027, 034, 035, 036 | 012 | Complex | 005 | A |
| `req-004b-cronograma-agenda-recalculo` | Agenda semanal, ausências, continuação, atraso, concluir tarefa, recálculo com 20/h | 4 (agenda) | 003, 008 | 002 | Large | 004a | B |
| `req-003a-tela-inicial-descoberta` | 5 cartões de produto e convite ao cronograma | 3 (Estado 1) | — | — | Medium | 001 | B |
| `req-003b-tela-inicial-rotina` | Mesa de Hoje, ações por subtópico, progresso, alternância de visão | 3 (Estado 2) | 008 | 002 | Large | 003a, 004b, 006, 007b, 032a, 033 | B |

### 2.6. Simulados

| Feature | Entrega | REQ | RN | NFR | Tamanho | Depende de | Dono |
|---|---|---|---|---|---|---|---|
| `req-020a-simulados-montagem` | Montagem automática, validação, troca manual, bloqueio após o 1º início, publicação dos `#01` | 20 (montagem) | 011, 031 | 012 | Large + D | 018a | A |
| `req-009-simulado-dois-turnos` | Lista, 2 turnos de 210 min, autosave, fila local, encerramento por job, nota líquida | 9 | 004, 011, 012, 013, 028, 031 | 002, 003, 016 | Complex | 011a, 020a | A |
| `req-010a-pos-simulado-resultado` | Nota, mapa de calor, Top 10 lacunas, revisão comentada, sem blur | 10 (resultado) | 005, 013 | 002 | Large + D | 009 | A |
| `req-010b-pos-simulado-benchmark` | Média, mediana, percentil, histograma, posição, a partir de 30 concluintes | 10 (benchmark) | 037 | 002, 012 | Large + D | 010a | A |
| `req-010c-erros-simulado-caderno` | Erros de pagantes no Caderno, treinar lacunas, job de importação retroativa | 10 (conversão) | 005, 024, 025 | 014 | Large + D | 008, 010a, 011b, 032b | A |
| `req-020b-simulados-metricas` | Painel psicométrico por item | 20 (métricas) | 037 | — | Large + D | 010b | B |

### 2.7. Pagamento e licenças

| Feature | Entrega | REQ | RN | NFR | Tamanho | Depende de | Dono |
|---|---|---|---|---|---|---|---|
| `req-023a-planos-e-precos` | Preços dos 12 produtos, tabela de acréscimo, cálculo de parcelas | 23 (preços) | 022, 033 | 012 | Large + D | 015 | A |
| `req-011a-modal-destravamento` | Modal com Passaportes e avulso do contexto, vindos da API | 11 (modal) | 029, 030 | — | Large + D | 001, 023a, 029 | A |
| `req-011b-checkout-pix-ativacao` | Dados fiscais cifrados, aceite, Pix, webhook idempotente, ativação da licença | 11 (Pix) | 014, 015, 024, 025, 042 | 006, 008, 014 | Complex | 011a | A |
| `req-011c-checkout-cartao-parcelado` | Cartão tokenizado, 1x a 12x com preço fixo | 11 (cartão) | 014, 033 | 006, 014 | Complex | 011b | A |
| `req-011d-nfse` | Emissão de NFS-e por pagamento (escopo depende da pergunta 13) | 11 (NFS-e) | 042 | 008, 014 | Complex | 011b | A |
| `req-012a-minha-assinatura` | Licenças, vigência, faturas | 12 (tela) | 015, 018 | — | Large + D | 011b | A |
| `req-012b-arrependimento-estorno` | Estorno de 100% até 7 dias, retorno ao Free com histórico | 12 (7 dias) | 016, 017, 018, 020 | 014 | Complex | 011c, 012a | A |
| `req-012c-vigencia-avisos-conciliacao` | Expiração, avisos de 30 e 7 dias, renovação empilhada, conciliação diária | 12 (vigência) | 015, 018, 020 | 014, 018 | Complex | 012a | A |
| `req-023b-vouchers` | CRUD de vouchers e aplicação no checkout | 23 e 11 (vouchers) | 019 | 012 | Complex | 011c | A |
| `req-030-upgrade-proporcional` | Iniciante para Avançado, proporcional aos dias restantes | 30 | 024, 025, 032, 033 | 014 | Complex | 011c, 012a | A |
| `req-022c-estorno-excepcional` | Estorno manual pelo Admin, auditado | 22 (estorno) | 017 | 014 | Complex | 012b, 022a | A |

### 2.8. IA

| Feature | Entrega | REQ | RN | NFR | Tamanho | Depende de | Dono |
|---|---|---|---|---|---|---|---|
| `req-035a-idiomas-motor-ia` | Cliente Gemini, 4 camadas, Teste de Nível e rodadas em uma frente, cotas, custo registrado | 35 (motor) | 038, 039, 040 | 002, 006, 007, 011 | Complex | 001, 011a | A |
| `req-035b-idiomas-frentes-e-relatorio` | As outras 3 frentes, roteamento de tijolos, Lista Viva, `.docx` | 35 (frentes) | 001, 039, 041 | — | Large + D | 035a | B |
| `req-036a-discursivas-acervo-redacao` | Lista filtrável, enunciado, editor com contadores | 36 (acervo) | 038 | 007 | Large + D | 011a, 019b | B |
| `req-036b-discursivas-correcao-ia` | Correção por rubrica, cota vitalícia de 2, teto mensal, histórico | 36 (correção) | 001, 038, 039 | 002, 006, 007, 011 | Complex | 035a, 036a | A |

### 2.9. P1 (25/01/2027)

| Feature | Entrega | REQ | RN | NFR | Tamanho | Depende de | Dono |
|---|---|---|---|---|---|---|---|
| `req-024-nps-admin` | Ativação, textos, prazos, cálculo, validação de feedback | 24 | — | — | Medium | 015 | A |
| `req-013-nps-aluno` | Painel não bloqueante após 14 dias | 13 | — | — | Medium | 003b, 024 | B |
| `req-025a-metricas-produto` | Aquisição, uso, conversão, receita, churn, metas, CSV | 25 (produto e receita) | 007 | — | Large | 012c | A |
| `req-025b-metricas-custo-ia` | Tokens e custo por modelo, dia e plano | 25 (IA) | 039 | — | Large + D | 035b, 036b | A |
| `req-028b-central-ajuda` | Artigos, busca, voto e gestão no Admin | 28 (P1) | — | — | Medium | 015, 028a | B |

## 3. Ordem de execução

Cada dev segue a sua fila da esquerda para a direita. A ordem foi conferida contra as dependências: nenhuma feature começa antes das que ela precisa.

| Marco | Entrega | Dev A (Claude Code) | Dev B (Antigravity) |
|---|---|---|---|
| M0 | Fundação | `000a` | `000b` |
| M1 | Entrar na plataforma e ter conteúdo | `029` → `015` → `001` | `028a` → `017a` → `018a` → `019a` |
| M2 | Estudar e comprar por Pix | `023a` → `011a` → `011b` → `012a` | `005` → `006` → `007a` → `007b` |
| M3 | Cronograma, simulado e treino | `004a` → `020a` → `009` → `010a` | `019b` → `033` → `032b` → `008` |
| M4 | Cartão, reembolso e IA | `035a` → `011c` → `012b` → `010b` → `010c` → `036b` | `036a` → `004b` → `035b` → `032a` |
| M5 | Rotina diária e operação | `023b` → `030` → `012c` → `011d` | `003a` → `003b` → `002` → `021` → `014` → `019c` → `034` |
| M6 | Fechamento do P0 | `022c` → `000c` | `022a` → `022b` → `020b` → `018b` → `026` → `016` → `027` → `031` → `017b` |
| M7 | P1 | `024` → `025a` → `025b` | `013` → `028b` |

**Pontos em que um dev espera o outro**

| Quem espera | O quê | O que fazer enquanto isso |
|---|---|---|
| Dev B, no início | `000a` na `main` | Exportar as telas do protótipo e conferir os arquivos de carga (contagens, codificação, colunas) |
| Dev A em `015` | `000b` na `main` | Fazer `029`, que é regra pura e banco |
| Dev B em `017a` | `015` na `main` | Fazer `028a` |
| Dev A em `001` | `028a` na `main` (links dos termos) | Concluir `015` |
| Dev B em `005` e `006` | `001` e `011a` na `main` | Fazer `018a` e `019a` |
| Dev A em `004a` e `020a` | `005` e `018a` na `main` | Seguir em `011b` e `012a` |
| Dev B em `008` e `004b` | `004a` na `main` | Fazer `019b`, `033` e `032b` |
| Dev B em `035b` | `035a` na `main` | Fazer `036a` e `004b` |
| Dev A em `036b` | `036a` na `main` | Fazer `011c`, `012b`, `010b` e `010c` |
| Dev A em `022c` | `022a` na `main` | Fazer `012c` e `011d` |
| Dev B em `013` (P1) | `024` na `main` | Fazer `028b` antes |

**Cronograma antes do treino.** O Caminho 2 do Treino Livre (`008`) sorteia questões das matérias do cronograma. Por isso, `004a` vem antes de `008`.

**Ordem que protege o lançamento.** `001`, `011a` e `011b` vêm cedo porque quase tudo depende de login, acesso e venda. O job de importação retroativa (`010c`) fica depois do webhook e do Caderno de Erros. A `000c` fecha o P0, mas SPF, DKIM e DMARC devem ser configurados já na `015`, que envia o primeiro e-mail.

**Telas do Admin que chegam depois de quem usa os dados.** O cronograma precisa de feriados e da data da prova, e as cotas precisam dos limites. Esses dados entram por seed em `000a` e `017a`. As telas `026`, `027` e `031` só permitem editá-los, por isso ficam no M6. A base já traz bancas, concursos, preços e 5 parâmetros carregados.

## 4. Divisão entre Dev A e Dev B

A divisão é por feature completa, como manda o `colaboracao.md`. O critério foi dar a cada dev um conjunto de pastas próprio.

- **Dev A:** fundação, acesso, login, pagamento, simulados, motor do cronograma e correção por IA. Fica com as 12 features Complex.
- **Dev B:** casca visual, conteúdo, estudo, telas que usam o cronograma e a IA, gestão de alunos e cadastros de apoio.

### Pastas de cada um

| Camada | Só Dev A | Só Dev B |
|---|---|---|
| `packages/core/src/` | `acesso`, `simulados`, `cronograma`, `parcelas`, `upgrade`, `erros.ts` | `arvore`, `conhecimento`, `flashcards`, `faixas` |
| `packages/contracts/src/` e `packages/db/src/consultas/` | `usuarios`, `simulados`, `planos`, `checkout`, `assinaturas`, `cronograma`, `idiomas`, `nps`, `metricas` | `alunos`, `arvore`, `questoes`, `conteudos`, `cadernos`, `flashcards`, `atualidades`, `alertas`, `discursivas`, `ajuda`, `configuracoes`, `concursos`, `editais`, `feriados` |
| `packages/integracoes/` | `asaas`, `email`, `gemini` | `storage`, `google-calendar` |
| `packages/ui/` | só usa e acrescenta componente novo | `tokens.css`, `CascaAplicacao`, `ArvoreAssuntos`, feedback |
| `apps/web/app/(aluno)/` | `simulados`, `assinatura`, `checkout`, `cronograma`, `idiomas` | `inicio`, `raio-x`, `questoes`, `caderno`, `flashcards`, `atualidades`, `discursivas` |
| `apps/web/app/admin/` | `login`, `admins`, `planos`, `vouchers`, `simulados`, `nps`, `metricas` | `alunos`, `lgpd`, `assuntos`, `questoes`, `conteudos`, `flashcards`, `atualidades`, `discursivas`, `alertas`, `configuracoes`, `concursos`, `bancas`, `editais`, `feriados`, `ajuda` |

`apps/web/servidor/` e `apps/worker/jobs/` seguem os mesmos domínios.

### Arquivos que os dois usam

| Arquivo | Como evitar conflito |
|---|---|
| `schema.prisma` e migrations | A `000a` entra com o schema completo, espelhando a base `kofi`. Depois disso, só mudanças pontuais, uma migration por vez, com aviso ao outro |
| `podeAcessar.ts` | A `029` escreve a matriz inteira de uma vez. As outras features só chamam a função |
| Menu da `CascaAplicacao` | A `000b` cria todos os itens do menu. Item sem tela pronta fica oculto por uma lista única, com uma linha por feature |
| `mensagens/catalogo.ts` | Proposta: um arquivo por domínio (`mensagens/checkout.ts`), reunidos em `catalogo.ts`. Exige um ajuste pequeno em `front-feedback.md` |
| `erros.ts` | A `000a` cria a lista de códigos. Cada feature acrescenta os seus em um commit pequeno, logo no início |
| `pnpm-lock.yaml` | A `000a` instala só o que a fundação usa. Quem adiciona biblioteca faz isso em um commit próprio, já com `main` atualizada |

### Onde uma feature entra na área do outro

A pasta tem um dono, mas alguns domínios têm duas features em sequência. Nesses casos, a segunda só começa com a primeira na `main`, e o dono da pasta aprova a seção do `design.md` que mexe nela.

| Feature | Dono | Mexe em | Começa depois de |
|---|---|---|---|
| `004b` | B | Cronograma (A) | `004a` |
| `035b` | B | Idiomas e cliente Gemini (A) | `035a` |
| `036b` | A | Discursivas (B) | `036a` |
| `010c` | A | Caderno de Erros e treino (B) | `032b` e `008` |
| `020b` | B | Simulados no Admin (A) | `010b` |
| `018b` | B | Recálculo de simulados (A) | `010b` e `010c` |
| `022a`, `022b` | B | Licenças e dados do aluno (A) | `012a` |
| `022c` | A | Ficha do aluno (B) | `022a` |
| `006`, `007b`, `033`, `034`, `036a` | B | Cotas em `consumo_free` (A) | `029`, sem alterá-la |

**Verificação cruzada:** o agente do Dev B verifica as features do Dev A, e o do Dev A as do Dev B, sempre em sessão nova.

## 5. O que precisa da resposta de vocês

Quase todas as perguntas trazem uma recomendação. Se concordarem, basta responder "ok" ao número. Os itens respondidos continuam na lista, com a decisão.

### 5.1. Fundação

1. **Versão da `tlc-spec-driven`: resolvida em 21/12/2026.** A 5.1.0 está no projeto (`.agents/skills/` e `.claude/skills/`) e na cópia global do Claude Code do Dev A. O Dev B deve conferir se tem uma cópia global antiga no Antigravity.
2. **Repositório: resolvida em 21/12/2026.** É **um só** (monorepo), com a raiz desta pasta e a estrutura `apps/` e `packages/` da PRD. O repositório `kofi-back`, que está vazio, passa a se chamar `kofi-cacd`. As pastas `front/` e `back/` e o repositório `kofi-front` deixam de ser usados; a `000a` remove as pastas antes do primeiro commit.
3. **Base `kofi`: resolvida.** A conexão é a mesma do projeto `mydiary-api`, trocando o nome da base. A senha vai só no `.env`. O que conferi, em modo de leitura:
   - 64 tabelas e a view `vw_atlas`, com os índices obrigatórios da PRD §3.3. A base foi criada por SQL, sem histórico do Prisma.
   - Só há dados iniciais: 2 concursos, 4 bancas, 1 edital, 12 preços e 5 parâmetros. **A carga editorial ainda não foi feita.**
   - A `000a` gera o `schema.prisma` a partir dela e cria a migration inicial, que o Dev B usa para montar a base dele.
4. **PRD oficial: resolvida.** A atual agora se chama `docs/engenharia/PRD_Kofi_CACD_v2.1.md`, o nome que as skills usam. A pasta `kofi-skills/`, com a versão antiga, foi removida.
5. **Arquivos citados pela PRD: resolvida, com uma pendência.** Tijolos, textos jurídicos e matriz de preços estão em `docs/engenharia/`. O protótipo estava em `Downloads` e foi copiado para lá. A carga (140 MB) continua em `Downloads\Seed_Producao_Kofi_PostgreSQL\`, só na máquina do Dev A. *Recomendação:* não colocar a carga no Git, porque ela contém gabaritos, espelhos e prompts. Subir em um bucket privado e dar acesso ao Dev B antes da `017a`.
6. **Ordem de corte: aprovada em 21/12/2026.** Se o prazo apertar, saem nesta ordem: `017b`, `016`, `027`, `031`, `020b`, depois `014` e `021`. Pagamento, acesso, simulados e LGPD não entram no corte.

### 5.2. Travam features específicas

**IA**

7. **Modelos Gemini** (`035a`, `036b`). Segundo a [página de descontinuação do Google](https://ai.google.dev/gemini-api/docs/deprecations), `gemini-2.5-pro` e `gemini-2.5-flash` têm desligamento em 01/12/2026. As chamadas passam a ir para `gemini-3.8-flash` e `gemini-3.5-flash-lite`. Isso muda a qualidade da correção e invalida os custos da PRD (R$ 0,51 por aluno Free). *Recomendação:* não depender do redirecionamento. Escolher os modelos com um teste sobre os 5 padrões de correção das discursivas, deixar o nome do modelo em `configuracoes` e recalcular custos e tetos.
8. **Teto de 300 interações por mês** (`035a`). É somado nas 4 frentes ou por frente? A RN-039 sugere o total, mas a tabela `ia_idiomas_estado` conta por frente. *Recomendação:* total.
9. **Discursivas no Free** (`036a`). As 2 correções valem para qualquer uma das 447 questões ou só para as marcadas `amostra_free`? *Recomendação:* qualquer uma, porque a PRD não restringe a cota.

**Preço e pagamento**

10. **Cartão nos avulsos: resolvida pela base.** `planos_precos` já tem os 12 preços. `preco_12x_fixo_centavos` guarda o **total** (107880 no Passaporte Iniciante), e `preco_cartao_fixo_centavos` cobre os R$ 30,00 do `AVULSO_SIM_UNIT`. No `AVULSO_IDIOMA_1`, o total fixo vale para as 6 parcelas de `parcelas_max`. A RN-033 será lida assim na spec: o valor fixo se aplica à quantidade máxima de parcelas do produto.
11. **Acréscimo de 2x a 11x** (`023a`, `011c`). A PRD, a matriz de preços e a base não trazem os percentuais. A tabela `parcelamento_acrescimos` está vazia. Quais são?
12. **Upgrade e valores pequenos** (`030`, `023b`). Com menos de 30 dias restantes, o upgrade é bloqueado ou só sugerimos renovar? Qual o valor mínimo por parcela? Pode existir voucher de 100%? *Recomendação:* só sugerir. Mínimo conforme o limite do Asaas, a confirmar com eles. Sem voucher de 100%, porque a cortesia já cobre esse caso.
13. **NFS-e** (`011d`). A PRD diz que a emissão é obrigatória e o protótipo promete "Nota fiscal eletrônica (NFS-e) automática", mas nenhum REQ define quem emite, quando, nem o que acontece com a nota no estorno. Também depende do CNPJ. *Recomendação:* emitir pelo Asaas, se ele atender o município da empresa. Se não der tempo, emitir manualmente na abertura e tirar a palavra "automática" da tela.

**Acesso e degustação**

14. **Cota de 8 apostilas, 80 questões e baralhos** (`029`, `006`, `007b`, `033`). A base marca as apostilas abertas com `amostra_free`, então o conjunto é **fixo**. Falta dizer quais são, e se são 8 arquivos (4 subtópicos nas duas trilhas) ou 8 subtópicos (16 arquivos). *Recomendação:* 8 subtópicos nas duas trilhas, porque a PRD fala em baralhos dos "8 subtópicos abertos". As questões não têm marcação, então valem as primeiras 40 + 40 que o aluno abrir.
15. **"Treinar minhas 10 maiores lacunas"** (`010c`). Quem comprou só simulado recebe esse botão (REQ-010), mas não tem acesso ao banco de questões (REQ-029). *Recomendação:* para esse aluno, a bateria usa só os itens que ele errou no simulado.
16. **Revanche** (`032b`). Itens de simulado podem voltar na Bateria de Revanche, apesar da RN-011? E o aluno que voltou ao Free pode refazer questões pagas que errou? *Recomendação:* sim para a primeira, porque só voltam itens que o próprio aluno já viu. Na segunda, ele vê o histórico, mas não gera bateria com questões pagas.

**Estudo e conteúdo**

17. **"✓ Concluir tarefa"** (`004b`, `003b`). Marca só a tarefa ou também conclui o subtópico na Base de Conhecimento? *Recomendação:* também conclui o subtópico quando for a última tarefa pendente dele.
18. **Subtópicos sem material** (`004a`, `007a`). São 389 subtópicos, mas só 360 têm apostila e baralho. Os 8 exclusivos de ESP e FR também não têm questões de TPS. O que aparece no Raio-X, e quanto tempo contam no cronograma? *Recomendação:* esconder o botão do que não existe e somar só o tempo do que existe, com um mínimo a definir.
19. **Data da próxima prova** (`004a`, `003b`). Na base, o Edital 2026 está marcado como próxima prova, mas sem data. Qual data usamos? *Recomendação:* uma data estimada para a prova de 2027, com o rótulo "data prevista".
20. **Calendário dos simulados** (`020a`, `009`). Só o `#01` está pronto. Quando sai o `#02`, e as duas trilhas saem juntas? Quem compra o ciclo no meio do ano recebe as edições já publicadas? O unitário vence em 365 dias, como está na base? *Recomendação:* trilhas juntas, acesso às edições já publicadas e 365 dias para fazer o unitário.

**Plataforma**

21. **Mobile-first ou desktop-first** (`000b`). A NFR-015 pede área do aluno mobile-first. O design system da `kofi-cacd` manda desktop-first. *Recomendação:* seguir a PRD na área do aluno e desktop-first no Admin, ajustando `front-design-system.md` e `frontend.md`.
22. **Vídeo de Boas-Vindas** (`002`). O arquivo existe? Onde fica hospedado? *Recomendação:* MP4 no Bucket com o player nativo do navegador, sem biblioteca nova.
23. **Admin** (`015`). Falta definir recuperação de senha, níveis de permissão e o que fazer se o e-mail do admin já for de um aluno. *Recomendação:* link de redefinição por e-mail, um único nível na Onda 1 e contas separadas por papel.
24. **E-mail** (`015`, `012c`). Resend ou SES? E quais e-mails existem além de convite, resultado do simulado e avisos de 30 e 7 dias? *Recomendação:* Resend, mais confirmação de compra e de reembolso.
25. **Ajustes no modelo de dados: aprovados em 21/12/2026** (`000a`). Por migration:
    - criar as tabelas de notificações da sineta e de convites de admin;
    - cifrar CEP, número e telefone (NFR-008). Hoje só o CPF é cifrado;
    - gerar os IDs em UUID v7 pela aplicação. Hoje o padrão da base é v4;
    - ajustar `usuarios` e `contas` ao Better Auth: a senha do admin está em `usuarios`, e ele a espera na tabela de contas.

26. **Matriz de preços e PRD divergem: resolvida.** Vale a PRD: só o `#01` de cada trilha é grátis, com Teste de Nível e 3 rodadas por frente de Idiomas e Literatura.
27. **Nome da empresa: resolvida.** É "Kofi Concursos", já trocado na PRD, nos Termos e na Política de Privacidade. A Política de Reembolso não citava o nome. A razão social registrada e o CNPJ ainda precisam entrar nos textos antes da abertura das vendas.

### 5.3. Vou assumir, se ninguém discordar

- "Erradas" e "acertadas" no Treino Livre usam a **última** resposta do aluno.
- O teto mensal de IA vira no dia 1º, no horário de Brasília.
- A trava de US$ 15 por dia bloqueia só o Free, somando Idiomas e Discursivas.
- Os 7 dias de arrependimento contam da **confirmação** do pagamento (REQ-012).
- O fingerprint usa o ID da conta quando o aluno não tem CPF cadastrado.
- Quem tem Passaporte e ainda não criou cronograma vê o Modo Rotina com o convite para criá-lo.
- Limites de requisição que a PRD não define ficam em `configuracoes`, com valores propostos em cada spec.

## 6. O que providenciar em paralelo

| Item | Necessário para |
|---|---|
| Projeto no Google Cloud com OAuth (telas de consentimento e URLs de retorno) | `001` |
| Chave da Google Calendar API | `031` |
| Conta Asaas sandbox. Depois, conta de produção com CNPJ | `011b`, abertura das vendas |
| Chave Gemini em plano pago | `035a` |
| Conta Resend ou SES e acesso ao DNS no Cloudflare | `015` |
| Acesso do Dev B à pasta de carga | `017a` |
| Projeto Railway (web, worker, Postgres, Bucket) e Sentry | `000a`, `018a`, `000c` |
| Dados cadastrais da empresa nos textos jurídicos | `028a`, abertura das vendas |

**Ambiente local:** nesta máquina, o `pnpm` está instalado mas não executa no Git Bash, e não há Docker. O Node é o 22.18 e o PostgreSQL, o 17. Os testes de integração vão usar o PostgreSQL local, e a CI, um Postgres da mesma versão. Falta confirmar qual versão o Railway vai rodar.

## 7. Próximos passos

1. Renomear `kofi-back` para `kofi-cacd` no GitHub e dar acesso ao Dev B.
2. Abrir a spec da `req-000a-fundacao`.
3. Responder às demais perguntas até a feature de cada uma começar. As mais próximas são a 21 (`000b`), 23 e 24 (`015`) e 11 (`023a`).
