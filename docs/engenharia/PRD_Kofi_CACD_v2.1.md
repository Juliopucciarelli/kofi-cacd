# Kofi CACD (`koficacd.com.br`) — Especificação Completa de Produto e Engenharia (`PRD v2.1 Oficial — Fonte Única de Verdade`)

> **Status:** Especificação Canônica Oficial Homologada pela Direção do Kofi (`Felipe Kaê Martins Prado + Diretoria Geral`) em **`21/12/2026`** após auditoria técnica integral contra os arquivos reais de carga do repositório, os Documentos Jurídicos `v1.1` e o Edital CACD 2026.  
> **Documento 100% Autossuficiente:** Esta especificação **substitui integralmente** o rascunho anterior `alice-cacd-spec-completa (1).md`. A equipe de engenharia **não deve consultar a versão `v1` antiga** (que continha regras revogadas de pontuação `+1/-1`, multa de 20%, blur no simulado gratuito, bloqueio de nível em questões/apostilas e semana de segunda a sexta).

| Metadado | Definição Oficial Homologada |
|---|---|
| **Marca & Domínio** | **Kofi CACD** (`https://koficacd.com.br` · DNS/SSL Cloudflare ativos · `koficacd@gmail.com`) |
| **Empresa Operadora** | SLU em formalização (`Kofi Concursos`, endereço fiscal SP, dados cadastrais/CNPJ inseridos antes da abertura de vendas) |
| **Janela de Lançamento** | **Onda 1 — MVP Completo (sem vídeo):** meta **`15/01/2027`**, teto **`20/01/2027`** · **Onda 2 (1.080 Videoaulas HLS + Grupos + Corpo/Foco):** Fevereiro/2027 |
| **Stack & Infraestrutura** | Monorepo `pnpm` · **Next.js 16** (App Router, TypeScript) + **Worker Node.js (`pg-boss`)** + **PostgreSQL** + **Prisma 7** + **Storage Bucket S3-compatível** no **Railway (`US East`)** |
| **Pagamentos & IA** | **Asaas** (Checkout Transparente: Pix `D+0` e Cartão `1x–12x`, sem renovação automática, sem antecipação automática na largada) · **Google Gemini API Empresarial** (`Gemini 2.5 Flash` para Idiomas/Literatura + `Gemini 2.5 Pro` para Discursivas 2ª Fase, *Context Caching*, **Zero-Prompt Exposto no Cliente**) |
| **Terminologia Obrigatória na UI** | **`Kofi` / `Kofi CACD`** (zero resíduo de *Alice* ou *Elora*) · **`Tela Inicial`** · **`Raio-X do Edital`** · **`tópicos e subtópicos`** (jamais exibir *"nós"*, *"folhas"*, *"Atlas"*, *"dupla revisão cega"* ou *"Âncoras 1..5"* na interface do aluno — restritos ao código/Admin) |

---

# Parte 1 — Discovery Consolidado, Modelo Comercial e Escopo de Lançamento

## 1. Produto, Posicionamento e Arquitetura Curricular (Edital CACD 2026)

O **Kofi CACD** é um sistema completo de preparação orientada pelo **Edital CACD 2026** (Edital nº 1, de 28/01/2026, retificado pelo Edital nº 2, de 10/02/2026), pela bibliografia primária verificada (obras clássicas, manuais, publicações da FUNAG, tratados, leis e jurisprudência) e por motores próprios de prática assistida por IA para **1ª Fase (TPS)** e **2ª Fase (Discursivas e Idiomas)** do Concurso de Admissão à Carreira de Diplomata (Instituto Rio Branco).

- **Estrutura Curricular Oficial (`AGENTS.md` — Fonte Única: `Edital\Edital_Alice_CACD_2026.md`):**
  - **14 Frentes Canônicas:** `GRAM` (Gramática/Interpretação/Redação), `LIT` (Literatura `LP 2.2`), `HB` (História do Brasil, incluindo PEB histórica até 1945), `HM` (História Mundial), `GEO` (Geografia), `PI 1` (Política Internacional — Teoria, Agenda Global e Integração), `PI 2` (Política Internacional — PEB pós-1945, Relações Bilaterais e Coalizões — *HPEB extinta como frente autônoma*), `ECON 1` (Micro, Macro e Moeda Digital), `ECON 2` (Economia Internacional e HEB), `DI` (Direito Interno), `DIP` (Direito Internacional Público), `ING` (Língua Inglesa 1ª e 2ª Fases), `ESP` (Língua Espanhola 2ª Fase) e `FR` (Língua Francesa 2ª Fase).
  - **250 itens oficiais únicos** do Anexo III desdobrados em **`389` tópicos e subtópicos acionáveis** (`381` com cobrança na 1ª Fase TPS + `8` exclusivos de `ESP` e `FR` na 2ª Fase). *(Nota técnica: o CSV de árvore possui `251` linhas de nível 2 apenas porque `LP 2.2` divide seus subtópicos entre `GRAM` e `LIT`; na UI do aluno exibir sempre **`250 itens oficiais`** e **`389 tópicos e subtópicos`**).*
- **Ativos Editoriais Prontos para Carga Inicial no Banco:**
  - **`14` Mapas Bibliográficos Completos (`2.093` referências primárias verificadas)** integrados 1:1 aos `389` subtópicos;
  - **`720` Apostilas Originais em Dupla Trilha ("Livro Vivo" HTML/Markdown — >20.000 páginas):** `360` da Trilha Iniciante (~40 págs./subtópico) + `360` da Trilha Avançada (~18 págs./subtópico), espelhadas 1:1;
  - **`16.306` Questões Comentadas no Banco de 1ª Fase:** `13.449` Certo/Errado oficiais Cebraspe/CACD + `775` Múltipla Escolha (`A–E`) oficiais Cebraspe/CACD (`14.224` oficiais) + `2.082` inéditas `C/E` calibradas (garantindo mínimo de `20` questões em todos os `381` subtópicos TPS);
  - **`6.480` Flashcards FSRS Homologados:** `360` baralhos × `18` cartões essenciais;
  - **`447` Questões Discursivas Oficiais do CACD (`2011–2026`, 16 anos completos):** cada questão acompanhada de dossiê editorial atualizado para 2026, rubrica analítica de conteúdo, critérios linguísticos (`CGPL`) e 5 padrões calibrados de correção no back-end (`Pacote_Banca_*.json`);
  - **Ciclo Anual de `17` Simulados Inéditos (de 21 em 21 dias):** `240` itens 100% inéditos `Certo/Errado` exclusivos por edição, em duas trilhas (`Iniciante` e `Avançada`).

---

## 2. Arquitetura Comercial: Conta Gratuita, Passaportes Anuais e Módulos Avulsos

### 2.1. Conta Gratuita Permanente (`R$ 0` — Login 1-Clique com Google)
- **Camada Aberta Permanente (Ilimitada):**
  1. `Raio-X do Edital` completo (`389` tópicos e subtópicos, fronteiras `ENTRA/EXCLUI` e status na Base de Conhecimento);
  2. Todos os `14 Mapas Bibliográficos` (`2.093` referências verificadas);
  3. `Mapa de Incidência do CACD por Frente` (`TPS 2003–2018`, `TPS 2024–2026` e `Discursivas 2ª Fase`);
  4. `Cronograma Anual & Agenda Semanal` de segunda a segunda com **recálculos ilimitados**;
  5. `Meu Caderno` (grifos e notas autorais ilimitados) e `Caderno de Erros` (sobre as questões degustadas no treino);
  6. **`1 Simulado Iniciante (#01)` + `1 Simulado Avançado (#01)`** (`240` itens inéditos cada) com **pós-simulado 100% desbloqueado (zero blur)**.
- **Super-Degustação Controlada dos Módulos Pagos (travas no servidor):**
  - `8` Apostilas integrais no Leitor Livro Vivo (ambas as trilhas);
  - `80` Questões comentadas (`40` Cebraspe outros concursos + `40` inéditas Kofi; questões `cacd_oficial` exibem cadeado no Gratuito);
  - Baralhos demonstrativos de `18` Flashcards nos `8` subtópicos abertos;
  - `1` Dossiê demonstrativo completo do Radar de Atualidades;
  - **Laboratório de Idiomas & Literatura com IA:** em **cada uma das 4 frentes (`ING`, `ESP`, `FR` e `LIT`)**, `1 Teste de Nível` (que posiciona no tijolo exato do aluno) + **`3` rodadas práticas corrigidas** + download do relatório `.docx` da Lista Viva (`4 × 4 = 16` chamadas Gemini 2.5 Flash = `R$ 0,27` máx.);
  - **Banca de Discursivas 2ª Fase com IA:** **`2` correções completas** no motor Gemini 2.5 Pro (`R$ 0,24` máx., cota vitalícia por `usuario_id`).
  - *(Custo máximo total de API por usuário gratuito que consumir 100% das 18 interações: **`R$ 0,51`**).*

### 2.2. Passaportes Anuais Completos (`365` dias · Sem Renovação Automática · Opção A Jurídica)

| Código Produto | Passaporte Anual | Escopo Integral Liberado por 365 Dias | Pix à Vista (`D+0`) | Cartão em 12x (`preco_12x_fixo`) |
|---|---|---|---|---|
| `PASSAPORTE_INICIANTE` | **Passaporte Iniciante Anual** | • **720 Apostilas** em Livro Vivo (**Trilhas Iniciante e Avançada liberadas juntas**)<br>• **Banco de 16.306 Questões** Comentadas (100% dos filtros, zero bloqueio de nível)<br>• **Laboratório Diário dos 3 Idiomas (`ING, ESP, FR`) + Literatura (`LP 2.2`)** com IA<br>• **Radar de Atualidades Semanal** integrado às apostilas<br>• **Meu Caderno & Caderno de Erros** ilimitados<br>• **Bônus Grátis:** **360 Baralhos de Flashcards FSRS** (`6.480` cartões) + **Ciclo dos 17 Simulados Iniciantes** | **`R$ 1.000,00`** | **`12x de R$ 89,90`**<br>*(`R$ 1.078,80` total)* |
| `PASSAPORTE_AVANCADO` | **Passaporte Avançado Anual** | • **Tudo do Passaporte Iniciante incluído**<br>• **Ciclo Anual Completo dos 17 Simulados Avançados** (de 21 em 21 dias)<br>• **Treinamento e Banca de Discursivas 2ª Fase com IA (`447` questões oficiais 2011–2026)** | **`R$ 1.260,00`** | **`12x de R$ 114,90`**<br>*(`R$ 1.378,80` total)* |

### 2.3. Módulos Avulsos (Licenças Anuais / Unitárias — Ancoragem Pró-Passaporte)

| Código Produto | Módulo Avulso | Pix à Vista (`D+0`) | Cartão (c/ `preco_parcela_fixo`) |
|---|---|---|---|
| `AVULSO_APOSTILAS` | Apostilas em Dupla Trilha (`720` apostilas) — 12 meses | **`R$ 490,00`** | `12x de R$ 44,90` |
| `AVULSO_QUESTOES` | Banco de `16.306` Questões Comentadas — 12 meses | **`R$ 450,00`** | `12x de R$ 41,90` |
| `AVULSO_IDIOMA_1` | Laboratório IA — 1 Frente Individual (`ING`, `ESP`, `FR` ou `LIT`) — 12 meses | **`R$ 120,00`** | `6x de R$ 21,90` |
| `AVULSO_IDIOMAS_4` | Pacote Completo Laboratório IA (`3 Idiomas + Literatura`) — 12 meses | **`R$ 360,00`** | `12x de R$ 33,90` |
| `AVULSO_DISCURSIVAS` | Treinamento e Banca de Discursivas 2ª Fase com IA (`447` oficiais) — 12 meses | **`R$ 420,00`** | `12x de R$ 38,90` |
| `AVULSO_SIM_INI_CICLO` | Pacote Anual Simulados Iniciantes (`17` edições) — 12 meses | **`R$ 290,00`** | `12x de R$ 26,90` |
| `AVULSO_SIM_ADV_CICLO` | Pacote Anual Simulados Avançados (`17` edições) — 12 meses | **`R$ 290,00`** | `12x de R$ 26,90` |
| `AVULSO_SIM_UNIT` | Simulado Inédito Avulso Unitário (`1` edição específica via `simulado_id`) | **`R$ 25,00`** | `1x de R$ 30,00` |
| `AVULSO_ATUALIDADES` | Radar de Atualidades & Conjuntura Diplomática Semanal — 12 meses | **`R$ 290,00`** | `12x de R$ 26,90` |
| `AVULSO_FLASHCARDS` | `360` Baralhos de Flashcards FSRS (`6.480` cartões) — 12 meses | **`R$ 190,00`** | `12x de R$ 17,90` |

---

## 3. Escopo de Entrega e Priorização de Sprints (Proteção da Meta `15–20/01/2027`)

| Onda / Sprint | Prazo Alvo | Requisitos Incluídos |
|---|---|---|
| **Onda 1 — `P0` Lançamento Comercial** *(bloqueante para abrir vendas)* | **`15/01/2027`** *(teto `20/01`)* | `REQ-001` (Auth Google + Aceite LGPD), `REQ-002` (Boas-Vindas + Vídeo), `REQ-003` (Tela Inicial 2 Estados), `REQ-004` (Cronograma Seg–Dom), `REQ-005` (Base Conhecimento), `REQ-006` (Treino C/E + ME), `REQ-007` (Raio-X 3 Abas + Livro Vivo Markdown + 14 Bibliografias), `REQ-008` (3 Caminhos + Filtros Veterano), `REQ-009` & `REQ-010` (Simulados 2 Turnos `+1/-0,25` + Pós-Simulado sem blur), `REQ-011` & `REQ-012` (Checkout Asaas + Opção A + CPF cripto), `REQ-014` (Alertas), `REQ-015..023`, `REQ-026`, `REQ-027`, `REQ-029`, `REQ-030`, `REQ-031` (Admin essencial), **`REQ-032` (Meu Caderno & Caderno de Erros)**, **`REQ-033` (Flashcards FSRS)**, **`REQ-034` (Atualidades)**, **`REQ-035` (Idiomas & Lit IA)**, **`REQ-036` (Discursivas 2ªF IA)**. |
| **Onda 1 — `P1` Pós-Estreia Imediata** *(não bloqueia dia 15/01)* | **`25/01/2027`** | `REQ-013` & `REQ-024` (Pesquisa NPS — só dispara após 14 dias de cadastro!), `REQ-025` (Painel de Métricas visual completo + gráficos — métricas brutas já gravadas em banco desde o Dia 1!), `REQ-028` (Central de Ajuda dinâmica — na largada pode usar FAQ estático). |
| **Onda 2 — Expansão Pós-MVP** *(sigilo comercial em Janeiro)* | **Fevereiro/2027** | `1.080` Videoaulas (`ffmpeg` + HLS + `Vidstack` + check 90% assistido), `Grupos de Apoio entre Pares` (Split Asaas `80/20`), pacote `Corpo, Respiração e Foco` (Split `70/30`), upgrade automático multi-avulso $\rightarrow$ Passaporte. |
| **Fora do Escopo Atual** | Pós-Onda 2 | App nativo iOS/Android, uso offline PWA, login por e-mail/senha para alunos, boleto, venda fora do Brasil, renovação automática no cartão, downgrade de plano, 2FA no Admin, coleta de sexo/idade. |

## 4. Objetivos e Métricas de Sucesso

| Objetivo | Métrica | Meta Inicial (90 dias) | Fonte |
|---|---|---|---|
| Validar disposição a pagar | Assinantes ativos (Passaportes + Avulsos) | `≥ 30` assinantes | `assinaturas` conciliadas c/ Asaas |
| Validar valor percebido | Feedbacks NPS 9–10 com comentário validado | `≥ 5` feedbacks | `nps_respostas` |
| Ativação 24h | `%` de cadastros que concluem 1ª atividade em até 24h | `≥ 50%` | `eventos_produto` |
| Retenção Semana 4 | `%` ativos na 4ª semana pós-cadastro | `≥ 30%` | `respostas`, `conclusoes_aula`, `ia_interacoes_log` |
| Conversão Free → Pago (30d) | `%` de cadastros convertidos em 30 dias | `≥ 5%` | `assinaturas` |
| Simulado Free como vitrine | `%` de Free que realizam ao menos 1 Simulado `#01` | `≥ 40%` | `realizacoes_simulado` |
| Custo de IA sobre Receita | Custo total API Gemini ÷ Receita bruta mensal | `< 5%` | `ia_interacoes_log` (`REQ-025`) |
| Estabilidade | Taxa de erro HTTP 5xx | `< 1%` | Sentry / logs estruturados |

---

# Parte 2 — Requisitos Funcionais (`REQ-001` a `REQ-036`), Não Funcionais (`NFR-001` a `NFR-018`) e Regras de Negócio (`RN-001` a `RN-042`)

## 1. Área do Aluno (`REQ-001` a `REQ-014`, `REQ-028` a `REQ-030`, `REQ-032` a `REQ-036`)

### `REQ-001` — Entrar com Google (Aluno) & Aceite LGPD · **Must**
- QUANDO o visitante clicar em `"Entrar Grátis com Google"` (com aviso legal visível abaixo do botão: *"Ao continuar, você concorda com nossos Termos de Uso e Política de Privacidade"*) e autorizar no Google OAuth (`escopos: openid email profile`), O SISTEMA DEVE criar a conta no plano `Free` com nome, e-mail verificado, foto, `termos_versao_aceita` e `termos_aceito_em`, direcionando à `Tela Inicial` com o Modal de Boas-Vindas (`REQ-002`).
- O SISTEMA DEVE identificar o aluno pelo `accountId` (`sub`) do Google (atualizando nome/e-mail/foto a cada login) e nunca conceder privilégios de `/admin` a um login de aluno.
- A sessão DEVE durar até `30 dias` sem novo login, respeitando o limite estrito de **`2` sessões simultâneas** (entrar num 3º dispositivo encerra a sessão mais antiga com aviso `"Sua conta foi acessada em outro dispositivo"`, `NFR-017`).

### `REQ-002` — Modal de Boas-Vindas com Vídeo Oficial · **Must**
- QUANDO uma conta de aluno for recém-criada (`boas_vindas_vista_em IS NULL`), O SISTEMA DEVE exibir sobre a `Tela Inicial` o Modal de Boas-Vindas contendo o nome do aluno, o **player leve do Vídeo Oficial de Boas-Vindas (~3 min)**, os pilares do Kofi CACD e a lista transparente do acesso gratuito e da super-degustação, com botão `"Explorar a Plataforma"`.
- QUANDO o aluno fechar o modal (`"Explorar a Plataforma"`, `"X"` ou `Esc`), O SISTEMA DEVE gravar `boas_vindas_vista_em` e nunca mais reexibi-lo em nenhum dispositivo; se fechar a aba sem dispensar, reexibe no próximo acesso.

### `REQ-003` — `Tela Inicial` Adaptativa em 2 Estados (Descoberta vs. Rotina Diária) · **Must**
- **Estado 1 — Modo Descoberta** *(enquanto o aluno não tiver cronograma criado nem Passaporte ativo)*:
  - O SISTEMA DEVE exibir os **5 cartões clicáveis dos produtos pagos campeões** (cada um levando em 1 clique à respectiva área): **(1) 720 Apostilas em Dupla Trilha**, **(2) Banco de 16.306 Questões Comentadas**, **(3) Simulados Inéditos a cada 21 Dias**, **(4) Laboratório Diário de Idiomas & Literatura com IA** e **(5) Treinamento e Banca de Discursivas 2ª Fase com IA** *(sem repetir cartão de Raio-X/Bibliografias para manter a tela limpa, pois já ficam fixos com selo `Grátis` na barra lateral)*.
  - O SISTEMA DEVE exibir um convite discreto e sem pressão: *"Já quer organizar sua rotina até a prova? Montar meu Cronograma Anual →"*.
- **Estado 2 — Modo Rotina Diária** *(ativa automaticamente quando o aluno cria seu cronograma ou contrata um Passaporte, mantendo um botão discreto `Mesa de Hoje ⇄ Visão dos Produtos` no topo)*:
  - O SISTEMA DEVE exibir no topo a **Mesa de Estudo de Hoje**: subtópicos agendados para hoje (e eventuais atrasados com aviso `"↻ Recalcular rota de hoje sem dívida"`), trazendo **dentro de cada subtópico os botões expansíveis de ação direta** (`📖 Ler Apostila` · `✍️ Fazer 20 Questões` · `🗂️ Revisar 18 Flashcards` · `📓 Meu Caderno` · `✓ Concluir tarefa`), barra de progresso na Base de Conhecimento, data projetada de conclusão do ciclo e dias até a prova.
  - Abaixo da Mesa de Hoje, O SISTEMA DEVE exibir uma faixa compacta de acesso rápido aos laboratórios contínuos (*Idiomas & Literatura IA, Discursivas 2ª Fase IA, Simulados, Treino Livre e Caderno de Erros*).

### `REQ-004` — Cronograma Anual & Agenda Semanal (Segunda a Segunda, Sem Trava de Recálculo) · **Must**
- Assistente em **5 etapas** (`1. Prova e data de corte` $\rightarrow$ `2. Seleção de Matérias, Tópicos e Subtópicos na ordem natural do Edital` $\rightarrow$ `3. Carga horária [4–70h/semana], Dias ativos de Segunda a Segunda [1–7 dias], Trilha de referência de tempo, Feriados nacionais e Ausências` $\rightarrow$ `4. Organização [Ordem do Edital vs. Faixas de Incidência A→D] + Prévia sem gravar` $\rightarrow$ `5. Revisão e Conclusão`).
- **Dias de estudo de Segunda a Segunda (`RN-035`):** o aluno escolhe livremente quais dias da semana estuda (incluindo sábado e domingo); `capacidade_diaria = horas_semana ÷ qtd_dias_ativos`, pulando ausências e feriados marcados.
- **Tempo realista do bloco (`RN-034` — sem somar as duas apostilas juntas!):** soma o tempo da apostila da **trilha escolhida como referência de tempo** (`Iniciante ~110 min` ou `Avançada ~70 min`, ajustado por multiplicador de ritmo `0,8x / 1,0x / 1,3x`) + **20 questões comentadas (`~40 min`)** + **18 flashcards (`~15 min` Ini / `~10 min` Adv)** $\rightarrow$ base `~2h45` (Iniciante) ou `~2h00` (Avançada).
- **Atalhos na Etapa 2:** `"Selecionar 1ª Fase TPS (381)"`, `"Todo o Edital (389)"`, `"Selecionar toda a matéria"`, espelhando a Base de Conhecimento (`REQ-005`). Se as tarefas não couberem até a data final, entram as de maior prioridade de incidência (`RN-027`) e o restante aparece em `"Ficou de fora"`.
- **Recálculo 100% Gratuito e Ilimitado (`RN-003`):** qualquer plano (inclusive `Free`) pode recalcular a rota quantas vezes precisar sem bloqueio comercial (mantendo apenas *rate-limit* técnico anti-bot de `20 recálculos/hora`).

### `REQ-005` — Base de Conhecimento Única do Aluno · **Must**
- Mantém por `(usuario_id, assunto_id)` o status único `concluído` ou `não concluído`, propagado atomicamente em transação única (`alterarConhecimento`): pai concluído conclui descendentes; todos os filhos concluídos concluem o pai; nó reaberto reabre ancestrais; concluir folha retira suas tarefas pendentes do cronograma; desempenho em questões ou simulados **não** altera a base; histórico preservado em `base_conhecimento_eventos`.

### `REQ-006` — Resolução de Questões (`Certo/Errado` e `Múltipla Escolha`) + Blindagem Antipirataria · **Must**
- **Formatos suportados no Banco de `16.306` Questões:**
  - `certo_errado` (`13.449` oficiais + `2.082` inéditas = `15.531` itens): botões `Certo (C)` e `Errado (E)` + `Confirmar`;
  - `multipla_escolha` (`775` questões históricas Cebraspe/CACD): exibe as alternativas `A` a `E` (`alternativas_me JSONB`) com seleção única + `Confirmar`.
- **Zero segregação por nível entre pagantes:** assinantes de `Passaporte Iniciante`, `Passaporte Avançado` ou `AVULSO_QUESTOES` acessam integralmente **todas as `16.306` questões**.
- **Degustação no `Free` (`RN-001`):** até `40` questões `mesma_banca` + `40` `inedita` (`80` totais); itens `cacd_oficial` exibem cadeado sem enviar enunciado/gabarito ao navegador e abrem o Modal de Destravamento (`REQ-011`).
- **Entrega sob demanda antipirataria:** a API entrega apenas o lote paginado da sessão ativa (sem `gabarito` e sem comentários); `gabarito`, `comentario_cirurgico`, `comentario_legado`, `AlertaAtualizacao` e link da Apostila só são retornados após o `POST /api/v1/questoes/{id}/respostas`, sob *rate-limit* anti-scraping.
- Ao errar qualquer questão, O SISTEMA DEVE inseri-la automaticamente no **`Caderno de Erros`** (`REQ-032`). Toda questão exibe os botões `"+ Salvar nota no Meu Caderno"`, `"Abrir Apostila deste subtópico"` e `"Reportar imprecisão"`.

### `REQ-007` — `Raio-X do Edital`, 720 Apostilas em "Livro Vivo" (Markdown/HTML) e 14 Mapas Bibliográficos · **Must**
- **UX Anti-Poluição no `Raio-X do Edital`:**
  - *Fechado:* cada subtópico ocupa **1 única linha limpa** (`Checkbox Concluído` + `Código` + `Pílula Faixa A–D & Incidência TPS/2ªF` + `Título do Subtópico` + `Resumo discreto: Apostila lida · X/Y questões` + seta `▾`).
  - *Expandido (ao clicar):* abre gaveta organizada em **3 abas limpas**:
    1. **`1. Apostilas (Dupla Trilha)`:** acesso direto à `Trilha Iniciante` e à `Trilha Avançada` com botão `"✓ Marcar leitura concluída"` (concluir apostila não conclui o subtópico na Base de Conhecimento à força);
    2. **`2. Questões & Flashcards (18)`:** totais (`Não respondidas / Certas / No Caderno de Erros`), botão `"Treinar 20 Questões"` e `"Revisar 18 Flashcards"`;
    3. **`3. Bibliografia Gratuita & Incidência`:** **100% gratuito em todos os planos**, exibindo `bibliografia_primaria_md`, `fronteira_entra`, `fronteira_exclui` e as contagens separadas (`TPS 2003–2018`, `TPS 2024–2026` e `Discursivas 2ª Fase`).
  - Inclui busca instantânea (`≥ 2` letras, `unaccent`), filtro (`Todos / Pendentes / Concluídos`) e botão `"📓 Abrir Meu Caderno neste subtópico"`.
- **Leitor Web Nativo "Livro Vivo" (Onda 1 — sem PDF baixável):**
  - Renderiza as `720` apostilas a partir de `conteudos.corpo_md` (HTML tipográfico responsivo, índice lateral de seções, alternância em 1 clique `Trilha Iniciante ⇄ Trilha Avançada`).
  - **Dupla Trilha liberada em ambos os Passaportes** (e em `AVULSO_APOSTILAS`); no `Free`, degustação de `8` apostilas completas.
  - Seleção de texto abre popover `"+ Salvar grifo no Meu Caderno"` (`REQ-032`); cada renderização injeta *fingerprinting* invisível antipirataria vinculado à conta/CPF criptografado do leitor.
- **Vídeos (`[Onda 2 — Fevereiro/2027]`):** pipeline `ffmpeg`/HLS/`Vidstack`/90% assistido fica fora da UI da Onda 1.

### `REQ-008` — Banco de Questões: 3 Caminhos de Treino Livre & 2 Filtros de Veterano · **Must**
- Disponível para pagantes (`Passaporte Iniciante`, `Passaporte Avançado` e `AVULSO_QUESTOES`) sobre `100%` das `16.306` questões, com tamanho de bateria **`10`, `20` *(padrão)*, `30` ou `50` itens**:
  1. **Caminho 1 — Filtro Direcionado:** frente, tópico/subtópico, ano, tipo (`certo_errado` / `multipla_escolha`), situação (`não respondidas`, `erradas`, `acertadas`) e busca por palavra-chave (`GIN + unaccent`);
  2. **Caminho 2 — Bateria Aleatória das Matérias do Meu Cronograma:** sorteia questões mistas **somente** dos subtópicos já estudados/ativos no cronograma do aluno (revisão espiral sem matéria não vista);
  3. **Caminho 3 — Giro Geral do Edital (1ª Fase TPS):** sorteia bateria transversal das 12 frentes objetivas.
- **Dois Filtros Avançados de Veterano disponíveis nos 3 Caminhos:**
  - **Filtro de Origem (`categoria_origem`) + Atalho *"Modo Veterano: Excluir provas passadas do CACD"*:** combina livremente `cacd_oficial` (`5.153`), `mesma_banca` (`9.071`) e `inedita` (`2.082`), ou seleciona em 1 clique **`mesma_banca + inedita` (`11.153` questões)**;
  - **Filtro de Profundidade & Fronteira (`classificacao`):** combina **`nuclear_direta`** (`10.735` oficiais + inéditas), **`aprofundamento`** (`2.825` oficiais + inéditas) e **`fronteira_transversal`** (`664` oficiais + inéditas).

### `REQ-009` — Simulados Inéditos (21 em 21 Dias · 2 Turnos de `3h30` · Pontuação Literal CACD 2026) · **Must**
- Cadernos de **`240` itens `100% Certo/Errado` exclusivos** (`exclusiva_simulado = true`, nunca aparecem no banco diário), publicados de 21 em 21 dias (`17` edições/ano) em duas trilhas: **Iniciante** e **Avançada**.
- **Aplicação fiel ao dia oficial do TPS (`NFR-016` — cronômetro server-side em 2 turnos independentes):**
  - **Turno 1 — Caderno Manhã (`itens 1 a 120`, `210 min` = `3h30`):** ao iniciar, o servidor fixa `turno1_expira_em = NOW() + 210 min`. Ao concluir ou esgotar o tempo, o Turno 1 fecha (sem revelar gabarito) e o aluno pode descansar livremente antes de iniciar o Turno 2;
  - **Turno 2 — Caderno Tarde (`itens 121 a 240`, `210 min` = `3h30`):** ao clicar em `"Iniciar Turno 2"`, o servidor fixa `turno2_expira_em = NOW() + 210 min`. Ao finalizar o Turno 2 (ou optar por encerrar antecipadamente deixando o Turno 2 em branco), o simulado inteiro é apurado (`finalizada_em`). Autosave contínuo a cada clique; realização única por aluno (`RN-012`).
- **Pontuação Literal do Edital CACD 2026 (subitens `5.2`, `5.13.2` e `5.13.4` — `RN-013`):**
  - **`+1,00` ponto** por acerto; **`-0,25` ponto** por erro (**4 erros anulam 1 acerto**); **`0,00` ponto** em branco;
  - Escala: **`-60,00` a `+240,00` pontos** (nota eliminatória oficial de referência: **`120,00` pontos**).
- **Acesso:** `#01 Iniciante` e `#01 Avançado` com `simulado_free = true` (abertos a todas as contas Free); ciclo `#02–#17 Iniciante` liberado nos 2 Passaportes (e em `AVULSO_SIM_INI_CICLO`); ciclo `#02–#17 Avançado` liberado no `Passaporte Avançado` (e em `AVULSO_SIM_ADV_CICLO`); qualquer edição individual liberável via `AVULSO_SIM_UNIT`.

### `REQ-010` — Pós-Simulado **100% Sem Blur no Free**, Benchmark (`≥ 30` alunos) & Sincronização Retroativa · **Must**
- Ao finalizar qualquer simulado (inclusive `#01` para contas `Free`!), O SISTEMA DEVE exibir em até `5 s` **100% dos dados sem ofuscação (`zero blur`)**:
  1. Acertos, erros, brancos, **Nota Líquida oficial (`+1,00 / -0,25`)**, `%` de `240` e distância para a nota de corte;
  2. **Benchmark da turma** assim que houver **`≥ 30` concluintes** (`min_participantes` padrão configurável no Admin): média, mediana, maior nota, posição, percentil, histograma, desempenho por frente × média e tempo;
  3. **Mapa de Calor completo** pelas 14 frentes e subtópicos (5 faixas de cor + cinza para sem itens);
  4. **Top 10 Maiores Lacunas** ordenadas por `incidencia × (1 − taxa_acerto)`;
  5. **Revisão comentada item a item** dos 240 itens (resposta, gabarito, comentários, alertas e link da Apostila).
- **Conversão Limpa no `Caderno de Erros`:**
  - Para **pagantes** (*Passaporte Iniciante*, *Passaporte Avançado*, *Pacote Anual de Simulados* ou *comprador do Simulado Unitário*), os itens errados no simulado entram **automaticamente no `Caderno de Erros`** e o botão `"Treinar minhas 10 maiores lacunas agora"` gera a bateria imediata;
  - Para **alunos Free**, os erros do simulado `#01` **não** são enviados ao `Caderno de Erros`; a tela e o e-mail de resultado exibem quantos erros foram mapeados por subtópico com CTA claro de assinatura;
  - **Sincronização Retroativa Automática:** QUANDO um aluno Free que já concluiu um simulado `#01` confirmar o pagamento de um Passaporte (ou Pacote/Unitário de Simulado) via webhook do Asaas, O SISTEMA DEVE enfileirar job automático que **importa retroativamente os erros daquele simulado para o `Caderno de Erros`** e libera o botão `"Treinar minhas lacunas"`.

### `REQ-011` — Modal de Destravamento & Checkout Transparente Asaas · **Must**
- Registra `ponto_bloqueio` em `eventos_produto` em toda abertura do modal.
- Exibe os **Passaportes Anuais** (`Iniciante` e `Avançado`) e, quando acionado dentro de um módulo específico, também a opção do **Módulo Avulso** correspondente (ou oferta de **Upgrade Proporcional** para assinante Iniciante clicando em Simulado Avançado `#02+` ou Discursivas 2ª Fase após a 2ª degustação).
- **Checkout Transparente 100% dentro do Kofi (API Asaas):**
  - **Pix à vista (`D+0`):** exibe QR Code + copia-e-cola; ativação imediata via webhook idempotente;
  - **Cartão (`1x a 12x`):** `1x` = valor à vista; `2x a 11x` = valor à vista × `(1 + acrescimo_pct)`; `12x` = usa `preco_12x_fixo_centavos` se configurado no produto (cravando exatamente `12x R$ 89,90` e `12x R$ 114,90`) ou a tabela percentual se nulo; dados do cartão trafegam apenas por HTTPS para tokenização imediata no Asaas (nunca persistidos nem logados). **Sem antecipação automática de recebíveis na largada.**
  - **Vouchers (`RN-019`):** fixo (`R$`) ou `%`, uso único por aluno, aplicado sobre o valor à vista antes do parcelamento (quando voucher aplicado sobre produto com `preco_12x_fixo`, o parcelamento em 12x recalcula proporcionalmente pela taxa efetiva do produto).
  - **Dados Fiscais Criptografados (`dados_fiscais_usuario`):** valida `CPF` e coleta `CEP`, `número` e `telefone`, armazenando-os criptografados (`AES-256-GCM`) para **emissão obrigatória de NFS-e** e **marca d'água antipirataria** nas Apostilas Vivas.
  - **Aceite Jurídico Obrigatório (Opção A — Termos v1.1):** botão de pagar desabilitado até o aluno marcar ciência expressa da licença anual de 12 meses sem renovação automática, com entrega integral imediata do acervo digital, direito de arrependimento integral em até **7 dias corridos (art. 49 CDC)** e contratação definitiva sem reembolso proporcional a partir do 8º dia (links diretos para `Termos de Uso`, `Política de Privacidade` e `Política de Reembolso`).

### `REQ-012` — Gestão da Assinatura: Vigência, Renovação e Cancelamento (Opção A) · **Must**
- Tela `"Minha Assinatura"` exibe todas as licenças ativas do aluno (Passaporte e/ou Módulos Avulsos), forma de pagamento, valor pago, vigência de `365 dias`, histórico de faturas e avisos manuais faltando `30` e `7` dias (renovação antecipada inicia no dia seguinte ao término atual; expiração sem renovação devolve ao Free preservando 100% do histórico).
- **Até 7 dias corridos da confirmação da compra (Art. 49 CDC):** exibe botão `"Cancelar com reembolso integral (Direito de Arrependimento — até 7 dias)"`, que dispara estorno de `100%` via Asaas (Pix ou todas as parcelas do cartão), encerra a licença e retorna ao Free mantendo histórico.
- **A partir do 8º dia até o 365º dia:** **não há reembolso proporcional nem multa de 20%**; a tela exibe claramente `"Licença anual ativa até DD/MM/AAAA (sem renovação automática). Prazo legal de arrependimento (7 dias) encerrado em DD/MM/AAAA."`

### `REQ-013` — Pesquisa NPS na Plataforma *(Sprint P1 — `25/01`)* · **Should (Onda 1 P1)**
- Painel discreto não bloqueante para alunos com `≥ 14 dias` de conta e `≥ 1` tarefa/simulado concluído: *"De 0 a 10, quanto você recomendaria o **Kofi CACD** a um amigo que vai prestar o CACD?"* + comentário opcional. Repetição configurável (`90 dias`; reexibição após fechamento em `7 dias`, máx. `2` vezes).

### `REQ-014` — Alertas de Atualização Legislativa/Diplomática · **Must**
- Alertas cadastrados no Admin (`REQ-021`) vinculados a questões ou subtópicos aparecem em banner destacado na questão, na Apostila Viva e no subtópico do `Raio-X do Edital`, notificando na sineta interna os alunos que já estudaram o subtópico.

### `REQ-028` — Central de Ajuda Pública *(Sprint P1 — `25/01`)* · **Should**
- Artigos pesquisáveis (`unaccent`) agrupados por categoria, acessíveis sem login a partir da landing page, com voto `"Este artigo foi útil? (Sim/Não)"`.

### `REQ-029` — Matriz Central de Controle de Acesso (`podeAcessar`) · **Must**
- Função pura única em `packages/core` avaliada no servidor em **toda** rota protegida (nunca no cliente):
  - **Aberto a todos (inclusive `Free`):** `Raio-X`, `14 Bibliografias`, `Mapa de Incidência`, `Cronograma & Recálculos`, `Meu Caderno`, `Caderno de Erros` (sobre questões de treino), `Simulados #01` (com pós-simulado 100% sem blur), e cotas de super-degustação (`8` apostilas, `40+40` questões, `Teste+3` rodadas nas 4 frentes de Idiomas/Lit, `2` Discursivas 2ª Fase).
  - **`Passaporte Iniciante`:** libera `100%` das `720` Apostilas (ambas as trilhas), `100%` das `16.306` Questões + 3 Caminhos de Treino Livre, `100%` dos `6.480` Flashcards FSRS, `Radar de Atualidades`, `4` Frentes do Laboratório de Idiomas/Lit IA e `17` Simulados Iniciantes.
  - **`Passaporte Avançado`:** libera tudo do Iniciante + `17` Simulados Avançados + `447` Discursivas 2ª Fase com IA.
  - **`Módulos Avulsos`:** cada licença avulsa ativa (`assinaturas.status = 'ativa'`) desbloqueia estritamente seu módulo (ou o `simulado_id` específico em `simulados_avulsos_comprados`), podendo o usuário acumular múltiplos avulsos ativos.

### `REQ-030` — Upgrade Proporcional (`Passaporte Iniciante` $\rightarrow$ `Passaporte Avançado`) · **Must**
- Fórmula automática no checkout: `valor_upgrade = (preco_vista_avancado − preco_vista_iniciante) × dias_restantes ÷ 365`, pagável por Pix ou Cartão em até `12x`, mantendo a data de término original (sem voucher; arrependimento de 7 dias sobre o upgrade retornando ao Iniciante; se `< 30 dias` restantes, sugere renovar já no Avançado).
- **Migração de Módulo Avulso $\rightarrow$ Passaporte Anual (Onda 1):** atendida via **voucher de desconto proporcional** gerado pelo Admin (`REQ-023`) para o e-mail do aluno (automatização multi-avulso fica para a Onda 2).

### `REQ-032` — `Meu Caderno` & `Caderno de Erros` Automático · **Must**
- **`Meu Caderno` (100% Gratuito e Ilimitado):** popover `"+ Salvar no Meu Caderno"` ao selecionar texto em Apostilas Vivas (`REQ-007`), Dossiês de Atualidades (`REQ-034`) ou comentários de questões (`REQ-006`), além de criação livre de notas vinculadas a qualquer um dos `389` subtópicos; filtro por Frente, Subtópico, Tipo e busca textual.
- **`Caderno de Erros` Automático:** toda questão errada no treino (`REQ-006`/`008`) — e nos simulados para pagantes (`REQ-010`, inclusive importação retroativa ao assinar) — entra automaticamente na fila `pendente` agrupada por Frente/Subtópico. Botão `"Gerar Bateria de Revanche"` cria sessão de até 20 erros pendentes; ao acertar na revanche (ou marcar como superado), muda para `superado`.

### `REQ-033` — `360 Baralhos de Flashcards` (`6.480` Cartões) com Repetição Espaçada FSRS · **Must**
- Carga 1:1 dos `360` TSVs homologados (`6.480` cartões, `18` por subtópico teórico, colunas reais: `ID_Card`, `Subcodigo_Atlas`, `Nivel_Alvo`, `Tipo_Card`, `Frente_Pergunta`, `Verso_Resposta_Direta`, `Ancora_Prova_ou_Autor`).
- Revisão em 4 botões padrão **FSRS** (`Errei` · `Difícil` · `Bom` · `Fácil`) calculada em função pura em `packages/core` (`stability`, `difficulty`, `due_at`), acessível tanto por subtópico (`Mesa de Hoje` / `Raio-X`) quanto na fila global `"Revisões Vencidas de Hoje"`.

### `REQ-034` — `Radar de Atualidades & Conjuntura Diplomática Semanal` · **Must**
- Dossiês semanais em Markdown publicados no Admin (`semana_ref`, `titulo`, `resumo`, `corpo_md`, `fontes_json`, `amostra_free`), vinculados a `1..N` subtópicos dos `389`, podendo referenciar itens inéditos da semana e `Alertas de Atualização` (`REQ-014`). Filtráveis por Frente, Subtópico e Período, com botão `"+ Salvar grifo no Meu Caderno"` e link direto para a Apostila Viva correspondente. `1` dossiê completo aberto no `Free`.

### `REQ-035` — `Laboratório Diário de Idiomas (ING, ESP, FR) & Literatura (LP 2.2) com IA` · **Must**
- **Especificação pedagógica integral vinculada:** `Arquitetura_Completa_Tijolos_e_Roteamento_Idiomas_Literatura_Kofi_v2.md` (`FR-T1..T14`, `ESP-T1..T14`, `ING-T1..T15` [2ªF `70` pts Redação + `30` pts Versão], `LIT-T1..T6` + tabelas determinísticas de roteamento).
- **Zero-Prompt Exposto no Cliente (4 Camadas no Servidor):**
  - Cliente envia apenas `{ resposta_aluno }` (`máx. 1.200 chars`) para `POST /api/v1/laboratorio-idiomas/{frente}/interagir`.
  - Servidor chama **Gemini 2.5 Flash** (*Context Caching*): *(1)* System Core fixo (régua `🟢/🟡/🔴`, Blindagem de Escopo do Tijolo, **ignorar silenciosamente ausência de maiúscula inicial / erro de Shift**, Aposentadoria do `🟢 3/3`, Cláusula de Recurso Honesto); *(2)* Ficha exclusiva do Tijolo ativo; *(3)* Estado JSON compacto da `Lista Viva`; *(4)* Resposta JSON estruturada (`auditoria_html`, `delta_lista_viva`, `rodadas_limpas`, `proximo_exercicio`, `avancou_tijolo`).
- **1ª Sessão:** aplica **Teste de Nível** e posiciona o aluno direto no **Tijolo exato do seu domínio atual** (`T1` a `T13` / `LIT-T1` a `LIT-T6`).
- **Exportação `.docx` a Custo `R$ 0,00` de IA:** `GET /api/v1/laboratorio-idiomas/{frente}/relatorio.docx` gera o arquivo Word no servidor via biblioteca `docx` (TypeScript) a partir do JSON do PostgreSQL.
- **Quotas & Fair-Use:** `Free` = `Teste + 3 rodadas` em **cada uma das 4 frentes** (`16` chamadas totais) + `.docx` liberado; Pagantes = uso contínuo com teto invisível anti-bot de **`300` interações/mês** (`12 req/h` no Free; alerta diário `US$ 5/dia` e trava de segurança do tier gratuito em `US$ 15/dia`).

### `REQ-036` — `Treinamento e Banca de Discursivas da 2ª Fase com IA` (`447` Questões Oficiais `2011–2026`) · **Must**
- **Acervo real pronto para carga (`Pacote_Banca_*.json`):** **`447` questões discursivas oficiais do CACD (`2011–2026`)** cobrindo todas as provas da 2ª Fase (LP, ING, HB, PI, GEO, ECON, DIR, ESP e FR), vinculadas a `subcodigo_atlas_principal` e `subcodigos_atlas_secundarios`, com `enunciado_oficial_verbatim`, `nota_atualizacao_2026`, `rubrica_analitica_nc`, `avaliacao_linguistica_banca` e `cinco_versoes_ancora` *(mantidos estritamente no back-end, invisíveis ao aluno antes da entrega)*.
- O aluno redige sua resposta (`máx. 6.500 chars`, contador de palavras e estimativa de linhas manuscritas) e submete a `POST /api/v1/discursivas/{id}/corrigir`.
- O servidor chama **Gemini 2.5 Pro** (*Context Caching* sobre a rubrica oficial do Edital CACD 2026 e o pacote da questão — **Zero-Prompt Exposto**) e devolve JSON estruturado com: **(a) Nota de Conteúdo subcomando a subcomando**, **(b) Nota e auditoria linguística (`CGPL`)**, **(c) Diagnóstico de lacunas bibliográficas/conceituais** e **(d) Reescrita cirúrgica em prosa diplomática**, gravando histórico em `discursivas_submissoes`.
- **Quotas & Fair-Use:** `2` correções completas gratuitas **vitalícias por `usuario_id`** (disponíveis tanto no `Free` quanto para assinantes `Iniciante` que ainda não as tenham usado; a partir da 3ª abre Modal de Destravamento/Upgrade); Pagantes (`Passaporte Avançado` ou `AVULSO_DISCURSIVAS`) têm teto invisível anti-bot de **`40` correções/mês**.

---

## 2. Painel Administrativo (`/admin` — `REQ-015` a `REQ-027` + `REQ-031`)

- **`REQ-015` — Auth & Gestão de Admins (`Must`):** login separado `/admin` (e-mail + senha `≥ 12` chars com Argon2, bloqueio de `15 min` após `5` falhas, expiração em `8h` de inatividade, convite com link de `48h`, proibição de desativar o último admin ativo e log em `auditoria`).
- **`REQ-016` — Gestão Multi-Concurso (`Must`):** CRUD de concursos (`status: rascunho / ativo / inativo`), isolando árvore, questões, apostilas, flashcards, simulados, atualidades e discursivas por `concurso_id` (CACD ativo na Onda 1; pronto para Kofi Concursos / TJ Escrevente sem refatorar banco!).
- **`REQ-017` — Árvore de Assuntos, Bibliografias e Edição em Massa (`Must`):** CRUD hierárquico com drag-and-drop, edição em massa, importação/exportação CSV com prévia (incluindo `descritor_analitico`, `fronteira_entra`, `fronteira_exclui`, `incidencia_2003_2018`, `incidencia_2024_2026`, `incidencia_discursivas` e `bibliografia_primaria_md`), recálculo de `vw_atlas` e Faixas `A–D` (`A 40%`, `B 60%`, `C 75%`, `D restante`) em até `15 min`.
- **`REQ-018` — Importação CSV & Gestão de Questões (`Must`):** importador em 2 passos (`validar prévia` $\rightarrow$ `confirmar` em lotes de 500 via `pg-boss`, até `20.000` linhas UTF-8), aceitando `tipo IN ('certo_errado', 'multipla_escolha')`, `gabarito IN ('C','E','A','B','D')`, `alternativas_me` opcional e `classificacao IN ('nuclear_direta', 'aprofundamento', 'fronteira_transversal')`; recálculo de notas/benchmark se gabarito for alterado; fila de triagem de `"Reportes de imprecisão"`.
- **`REQ-019` — Gestão de Apostilas Vivas & Importadores de Conteúdo (`Must`):** CRUD e importação em lote das `720` Apostilas Markdown (`corpo_md`, `trilha: iniciante | avancado`, vínculos com subtópicos), além de importadores em lote para os `6.480` Flashcards TSV (`REQ-033`), Dossiês de Atualidades (`REQ-034`) e `447` JSONs Discursivas (`REQ-036`). *(Upload MP4/HLS permanece preparado na camada de mídias para ativação na Onda 2).*
- **`REQ-020` — Cadastro, Montagem Automática e Métricas de Simulados (`Must`):** montagem automática sobre itens `exclusiva_simulado = true` (`certo_errado`), relatório de validação e faltas, substituição manual, bloqueio de edição de itens após o 1º aluno iniciar, `min_participantes` padrão = **`30`**, pontuação `+1,00 / -0,25 / 0,00`, calibragem por dificuldade `1–5` (espelhando estudo CACD `2024–2026`) e painel completo de métricas psicométricas por item (`%` acerto `< 20%` ou `> 95%` em destaque).
- **`REQ-021` — Gestão de Alertas de Atualização (`Must`):** CRUD, vínculo em lote por códigos de questão/subtópico e disparo de notificações internas.
- **`REQ-022` — Gestão de Alunos, Assinaturas, Cortesias, Estorno Excepcional e LGPD (`Must`):** busca/filtros paginados (50/pág.), ficha do aluno (progresso, licenças ativas, histórico Asaas, uso de IA), concessão de cortesia com validade, fila `"Pedidos LGPD"` (exportação e exclusão em cascata em até `15 dias`, preservando registros financeiros/fiscais pseudonimizados por obrigação legal de 5 anos) e botão exclusivo do Admin `"Estorno Excepcional Manual"` (para hipóteses extraordinárias da Política de Reembolso §4).
- **`REQ-023` — Gestão de Planos, Módulos Avulsos, Parcelamento e Vouchers (`Must`):** edição de preços à vista + `preco_12x_fixo_centavos` opcional para os 2 Passaportes e todos os Módulos Avulsos, tabela de acréscimo de `2x a 12x` e CRUD de vouchers (fixo ou `%`, uso único por aluno, inclusive para emissão de voucher proporcional de migração `Avulso → Passaporte`).
- **`REQ-024` — Gestão NPS *(P1 — `25/01`)* (`Should`):** ativação, textos, prazos, cálculo de NPS e validação de feedbacks positivos.
- **`REQ-025` — Painel de Métricas + Telemetria de Custo de IA *(P1 visual — logs desde Dia 1)* (`Must/P1`):** Aquisição, Uso, Conversão por ponto de bloqueio, Receita, Churn/Renovação, Metas + **bloco de Consumo e Custo Estimado de Tokens Gemini (`Flash` vs `Pro`) por dia e por plano**, exportável em CSV.
- **`REQ-026` — Configurações Gerais (`Must`):** parâmetros por concurso (cortes A–D, tempos de bloco) e globais (limites da degustação gratuita, tetos anti-bot de IA `300/40`, hard-cap diário `US$ 15/dia`, mínimo benchmark `30`, avisos `30d/7d`), todos auditados.
- **`REQ-027` — Bancas e Editais (`Must`):** CRUD de bancas e editais com `data_prova`, flag `proxima_prova` e vínculo com subtópicos.
- **`REQ-031` — Feriados Nacionais (`Must`):** importação anual via Google Calendar API com prévia + edição manual.

---

## 3. Requisitos Não Funcionais (`NFR-001` a `NFR-018`)

| Código | Categoria | Requisito Objetivo & Verificação |
|---|---|---|
| `NFR-001` | Performance Front | `LCP ≤ 2,5 s` e `INP ≤ 200 ms` (p75, celular 4G). Lighthouse CI + Web Vitals. |
| `NFR-002` | Performance API | `p95 ≤ 500 ms` leituras, `≤ 1 s` escritas, `≤ 300 ms` gravação de resposta (chamadas de IA Gemini com streaming/spinner e timeout `≤ 45 s`). |
| `NFR-003` | Capacidade | Suportar `500` alunos simultâneos (`100` em simulado salvando respostas). Teste `k6` pré-lançamento. |
| `NFR-004` | Disponibilidade | `99,5%` mensal; manutenções entre `01h` e `05h` (Brasília). Monitor externo 1 min. |
| `NFR-005` | Backup | Backup agendado Railway + `pg_dump` diário no Bucket (retenção `30 dias`, `RPO 24h`, `RTO 4h`). |
| `NFR-006` | Segurança | TLS 1.2+, Argon2 em admins, OWASP Top 10, rate-limit em auth/checkout/questões/IA, tokenização cartão só no Asaas, webhooks validados por token e idempotentes. |
| `NFR-007` | Proteção de Conteúdo | Paginação antipirataria na API de questões (zero envio antecipado de gabarito/espelhos), *fingerprinting* invisível nas Apostilas Vivas, zero prompt IA exposto ao cliente (Onda 2: URLs pré-assinadas HLS `≤ 1h`). |
| `NFR-008` | Privacidade LGPD | Login Google mínimo + CPF/endereço fiscal criptografados (`AES-256-GCM`) em `dados_fiscais_usuario` para NFS-e e antipirataria; dados de cartão nunca persistidos/logados; DPA Railway (`US East`) + API empresarial Gemini sem uso de textos para treinamento; pedidos LGPD atendidos em `≤ 15 dias`. |
| `NFR-009` | Acessibilidade | WCAG 2.1 AA nas telas do aluno (contraste, teclado, foco, botões C/E e cronômetro). |
| `NFR-010` | Compatibilidade | Chrome, Edge, Firefox, Samsung Internet e Safari iOS 16+; PWA instalável (sem offline). |
| `NFR-011` | Observabilidade | Logs estruturados (`pino`, sem dados pessoais nem corpo de cartão), Sentry front/back/worker, alertas de taxa erro `> 2%`, falha de webhook ou teto diário de API IA. |
| `NFR-012` | Qualidade & Testes | Cobertura `Vitest ≥ 80%` em `packages/core` (faixas, base conhecimento, cronograma Seg–Dom, `+1/-0,25`, benchmark, FSRS, parcelas/override, upgrade, controle de acesso) + `Playwright` e2e nos fluxos críticos. |
| `NFR-013` | Localização | Português do Brasil, fuso `America/Sao_Paulo`, moeda `R$` com vírgula decimal. |
| `NFR-014` | Integridade Financeira | Toda ativação paga rastreável a `webhook_eventos` Asaas + conciliação diária automática com alerta de divergência. |
| `NFR-015` | Responsividade | Aluno mobile-first (`360px–1920px`, alvos `≥ 44×44 px`, zero rolagem horizontal); Admin desktop-first (`≥ 1280px`). |
| `NFR-016` | Cronômetro Server-Side | Início, tempo restante e encerramento dos 2 turnos de `3h30` do simulado calculados no servidor (tolerância `5 s` de rede). |
| `NFR-017` | Anti-Rateio Sessões | Máximo `2` sessões ativas por aluno; 3º login derruba a mais antiga com aviso. |
| `NFR-018` | E-mail Transacional | SPF, DKIM e DMARC configurados em `koficacd.com.br`; `95%` entregues em `≤ 5 min` com até `3` retentativas. |

---

## 4. Regras de Negócio Limpas e Consolidadas (`RN-001` a `RN-042`)

- **`RN-001` (Degustação Gratuita):** `8` apostilas (Livro Vivo), `40` questões `mesma_banca`, `40` `inedita`, `1` dossiê Atualidades, baralhos demonstrativos dos `8` subtópicos, `Simulados #01` (Iniciante e Avançado), `Teste + 3 rodadas` em cada uma das `4` frentes de Idiomas/Lit + `.docx`, e `2` Discursivas 2ª Fase (vitalício por `usuario_id`). Itens `cacd_oficial` ficam travados no Free. O que já foi aberto dentro da cota continua acessível.
- **`RN-002` (Acesso Gratuito Permanente):** `Raio-X`, `14 Mapas Bibliográficos`, `Incidência`, `Cronograma & Agenda`, `Meu Caderno`, `Caderno de Erros` (treino) e `Pós-Simulado #01` (sem blur) são abertos permanentemente.
- **`RN-003` (Recálculo do Cronograma):** **ilimitado em todos os planos** (inclusive `Free`), sujeito apenas a *rate-limit* técnico anti-bot (`20/hora`).
- **`RN-004` (Simulados Free):** conta Free realiza qualquer simulado com `simulado_free = true` (`#01 Iniciante` e `#01 Avançado`), uma única vez cada.
- **`RN-005` (Pós-Simulado Free Sem Blur + Caderno de Erros):** aluno Free vê **100% do resultado sem blur** (Nota, Corte, Benchmark, Mapa de Calor, Top 10 Lacunas e Revisão comentada); apenas a injeção dos erros do simulado no `Caderno de Erros` e o botão `"Treinar lacunas"` exigem licença paga (com importação retroativa automática ao assinar).
- **`RN-006` (Exclusivos Pagos):** Treino Livre (3 Caminhos + filtros de veterano), `16.306` questões sem limite, `720` apostilas, `6.480` flashcards, Atualidades semanais, ciclo completo de Simulados `#02–#17`, progressão completa de Idiomas/Lit IA e Discursivas 2ª Fase IA.
- **`RN-007` (Semana da Plataforma):** sábado `23h59` a sábado `23h59` (`America/Sao_Paulo`) para métricas semanais.
- **`RN-008` (Atraso e Continuação):** tarefa que excede a capacidade do dia gera continuação no próximo dia ativo; tarefa vencida não concluída dispara aviso `"Recalcular rota de hoje sem dívida"`.
- **`RN-009` (Carga Horária):** aluno informa `4` a `70` horas/semana (sugestão inicial `20h`, configurável).
- **`RN-010` (Base de Conhecimento):** status único `concluído/não concluído` por nó/subtópico com propagação pai↔filhos; acertos/erros em questões nunca alteram a base.
- **`RN-011` (Exclusividade Simulados):** questões `exclusiva_simulado = true` nunca entram no treino, busca ou cronograma.
- **`RN-012` (Realização Única):** cada simulado é realizado uma única vez (dividido nos 2 turnos de `3h30`).
- **`RN-013` (Nota Líquida Oficial CACD 2026):** **`+1,00` acerto, `-0,25` erro, `0,00` branco** (faixa `-60,00` a `+240,00`; corte eliminatório de referência `120,00`).
- **`RN-014` (Meios de Pagamento):** Pix à vista (`D+0`) ou Cartão `1x–12x` via Asaas Transparente; sem boleto; venda apenas no Brasil; sem antecipação automática na largada.
- **`RN-015` (Sem Renovação Automática):** licenças anuais de `365 dias` sem cobrança recorrente automática; avisos manuais `30` e `7` dias antes; renovação antecipada empilha `+365 dias` após o término atual.
- **`RN-016` (Arrependimento Legal — Art. 49 CDC):** cancelamento em até `7 dias corridos` da compra gera estorno integral (`100%`) automático no Asaas e retorno ao Free.
- **`RN-017` (Irretratabilidade Pós-7 Dias — Opção A Jurídica):** a partir do 8º dia corrido, pela entrega integral imediata do acervo digital, não há reembolso proporcional nem multa de 20% nem cancelamento de parcelas vincendas (salvo hipóteses excepcionais acionáveis manualmente pelo Admin em `REQ-022`).
- **`RN-018` (Fim da Vigência):** sem renovação, volta ao Free no dia seguinte ao término.
- **`RN-019` (Vouchers):** fixo (`R$`) ou `%`, uso único por aluno, validade obrigatória, aplicado sobre o preço à vista antes do parcelamento; vedado no upgrade automático `Iniciante → Avançado`; permitido na migração assistida `Avulso → Passaporte`.
- **`RN-020` (Preservação de Histórico):** retorno ao Free preserva integralmente respostas, caderno, erros, flashcards e simulados; apenas exclusão LGPD apaga dados pessoais/de uso (mantendo registros fiscais pseudonimizados por 5 anos).
- **`RN-021` (Cortesia):** Admin pode conceder qualquer Passaporte ou Módulo Avulso sem cobrança até data definida com motivo auditado.
- **`RN-022` (Escopo por Concurso):** toda licença pertence a um `concurso_id` (preparado para expansão Kofi Concursos).
- **`RN-023` (Retificação de Gabarito):** alterar gabarito de questão respondida recalcula acertos, `Caderno de Erros` e notas/benchmark dos simulados afetados.
- **`RN-024` & `RN-025` (Troca de Plano):** liberação imediata no webhook Asaas (incluindo importação retroativa de erros de simulado `#01`!).
- **`RN-026` (Questões Anuladas/Inativadas):** saem de sorteios novos; preservadas no histórico com etiqueta `"Anulada"`.
- **`RN-027` (Cronograma que Não Cabe):** prioriza por incidência (`Faixas A→D`) e lista o excedente em `"Ficou de fora"`.
- **`RN-028` (Sem Simulado Novo):** exibe `"Próximo simulado em [data]"` ou `"Novos simulados em breve"`.
- **`RN-029` & `RN-030` (Zero Bloqueio de Nível em Apostilas e Questões):** tanto o `Passaporte Iniciante` quanto o `Avançado` acessam **100% das `720` Apostilas (ambas as trilhas)** e **100% das `16.306` Questões**; a distinção `Iniciante vs. Avançado` aplica-se exclusivamente aos **Simulados (`#02–#17`)** e às **Discursivas 2ª Fase**.
- **`RN-031` (Trilhas de Simulado):** `Iniciante` (bônus nos dois Passaportes) e `Avançado` (incluso no Passaporte Avançado).
- **`RN-032` (Upgrade `Iniciante → Avançado`):** diferença proporcional aos dias restantes (`REQ-030`), mantendo data de término, sem voucher, arrependimento de 7 dias sobre o upgrade.
- **`RN-033` (Cálculo de Parcelas + Override `.90`):** `1x` = valor à vista; `2x–11x` = valor à vista × `(1 + acrescimo_pct)`; `12x` = usa `preco_12x_fixo_centavos` se definido no produto (ou tabela percentual se nulo), com arredondamento da diferença na 1ª parcela.
- **`RN-034` (Tempo da Tarefa):** soma exclusivamente a apostila da trilha de referência escolhida + `20` questões + `18` flashcards (jamais duplica as duas apostilas).
- **`RN-035` (Dias Ativos Segunda a Segunda):** o aluno marca de `1` a `7` dias na semana; capacidade diária = `horas_semana ÷ qtd_dias_ativos`, pulando ausências e feriados marcados.
- **`RN-036` (Data Final do Cronograma):** data da prova do edital `proxima_prova` (se aceita) ou data futura livre informada pelo aluno.
- **`RN-037` (Benchmark de Simulado):** ativado a partir de **`30` concluintes** (`min_participantes` padrão).
- **`RN-038` (Zero-Prompt Exposto):** nenhum prompt de sistema, ficha de tijolo ou espelho/âncora discursiva trafega para o navegador.
- **`RN-039` (Fair-Use Anti-Bot IA):** teto mensal invisível em contas pagas de **`300` interações/mês** em Idiomas/Lit e **`40` correções/mês** em Discursivas (`1.200 chars` / `6.500 chars` por envio).
- **`RN-040` (Zero Pedantismo de Shift em Idiomas):** o corretor de Idiomas/Literatura ignora silenciosamente ausência de maiúscula inicial por digitação rápida.
- **`RN-041` (`.docx` a Custo Zero de IA):** relatórios de encerramento de Idiomas/Literatura são montados programaticamente no servidor a partir do JSON do banco (`R$ 0,00` de API).
- **`RN-042` (Armazenamento Fiscal & Antipirataria):** `CPF` e endereço fiscal básico do pagante são guardados criptografados (`AES-256-GCM`) para emissão de NFS-e e marca d'água digital nas Apostilas Vivas.

---

# Parte 3 — Design Técnico Completo e Autossuficiente

## 1. Arquitetura & Organização do Monorepo (Railway `US East`)

```text
apps/
  web/            Next.js 16 (app/(publico), app/(aluno), app/admin, app/api/v1, app/api/webhooks)
  worker/         Node.js + pg-boss (jobs: importação CSV/JSON, recálculos, benchmark, e-mails, conciliação Asaas; Onda 2: ffmpeg)
packages/
  db/             schema.prisma (Prisma 7), migrations, SQL vw_atlas, seeds dos CSVs/TSVs/JSONs
  core/           regras puras + Vitest ≥ 80% (faixas, conhecimento, cronograma, +1/-0.25, benchmark, FSRS, parcelas, upgrade, podeAcessar)
  contracts/      schemas Zod (APIs, CSVs, JSONs de resposta estruturada Gemini)
  ui/             Tailwind CSS + Radix/shadcn (design system Kofi: Petróleo, Esmeralda e Areia — tokens em `.agents/skills/kofi-cacd/references/front-design-system.md`)
```

## 2. Decisões Arquiteturais Consolidadas (`ADR-01` a `ADR-23`)

| ADR | Decisão | Escolha Oficial |
|---|---|---|
| `ADR-01..04` | Stack Base | Node.js + TypeScript · Next.js 16 (App Router) · Prisma 7 · PostgreSQL Railway (volume + backups) |
| `ADR-05` | Autenticação | **Better Auth** (Google OAuth p/ alunos com limite de 2 sessões; e-mail+senha Argon2 p/ `/admin`) |
| `ADR-06..09` | Filas, Hospedagem & Storage | `pg-boss` no Postgres (sem Redis) · Docker no Railway (`US East`) · Storage Bucket S3-compatível |
| `ADR-10..11` | Vídeo *(Onda 2)* | HLS (`ffmpeg`) + `Vidstack` via URLs pré-assinadas (`≤ 1h`) — **desativado na Onda 1** |
| `ADR-12` | Apostilas *(Atualizado Onda 1)* | **Leitor Web Nativo "Livro Vivo" (HTML/Markdown)** com sanitização, popover de grifo para `Meu Caderno` e *fingerprinting* invisível (sem PDF baixável) |
| `ADR-13 / 21` | Pagamentos & Checkout | **Asaas Transparente** (Pix `D+0` + Cartão `1x–12x` tokenizado, sem assinatura recorrente, sem antecipação automática na largada) |
| `ADR-14..18` | E-mail, Obs., Validação, UI, Testes | Resend/SES (SPF/DKIM/DMARC) · Sentry + `pino` · Zod · Tailwind + Radix/shadcn · Vitest + Playwright |
| `ADR-19..20` | Vínculos & Incidência | Tabelas N:N (`questao_assuntos`, `edital_assuntos`, `atualidades_assuntos`) + view materializada `vw_atlas` |
| `ADR-22` | Motor de IA *(Novo)* | **SDK oficial Google Gemini API no servidor** (`gemini-2.5-flash` p/ `REQ-035`, `gemini-2.5-pro` p/ `REQ-036`) com *Context Caching*, JSON Schema estrito (`responseSchema`), Zero-Prompt Exposto e telemetria de custo em `ia_interacoes_log` |
| `ADR-23` | Exportação `.docx` *(Novo)* | Biblioteca **`docx` (TypeScript)** no servidor gerando relatório Word da Lista Viva direto do JSON do banco (`R$ 0,00` de IA) |
| `ADR-24` | Seed Idempotente & Multi-Concurso *(Novo)* | Toda carga editorial (`packages/db/seed` / `worker`) opera estritamente via **`UPSERT` por chave natural imutável `(concurso_id, codigo)`** (proibido `TRUNCATE` em produção) e esquema agnóstico de pontuação/alternativas (`peso_acerto`/`peso_erro` e `alternativas_me JSONB` para 4 ou 5 opções), pronto para **Kofi CACD**, **Kofi TJSP** e futuros **Vestibulares** |

## 3. Modelo de Dados Completo (PostgreSQL / Prisma 7 — Alinhado 1:1 aos Arquivos do HD)

*(Convenções: `id UUID` v7, valores monetários em centavos `INTEGER`, timestamps `TIMESTAMPTZ`, escopo explícito por `concurso_id` inclusive nas tabelas operacionais do aluno, e chave natural imutável `UNIQUE(concurso_id, codigo)` em todas as tabelas editoriais para carga via `UPSERT` idempotente.)*

### 3.1. Banco de Conteúdo Editorial
| Tabela | Colunas Principais (1:1 com os Arquivos de Carga Prontos) |
|---|---|
| `concursos` · `bancas` · `editais` · `edital_assuntos` | Multi-concurso (`status: rascunho/ativo/inativo`), bancas (sigla única), editais (`data_prova`, `proxima_prova` único parcial por concurso). |
| `assuntos` *(+ `vw_atlas`)* | `id`, `concurso_id`, `pai_id`, `codigo` (`UNIQUE(concurso_id, codigo)`), `nivel_arvore (1..3)`, `ordem`, `ordem_edital`, `nome`, `codigo_edital_literal`, `escopo_fase` (`1a_fase_tps`, `2a_fase_exclusiva`), `descritor_analitico TEXT`, `fronteira_entra TEXT`, `fronteira_exclui TEXT`, `incidencia_2003_2018 INT`, `incidencia_2024_2026 INT`, `incidencia_discursivas INT`, `incidencia_propria NUMERIC(10,2)`, `incidencia_indice_peso_total NUMERIC(10,2)`, `bibliografia_primaria_md TEXT` *(alimenta a Aba 3 Gratuita do `Raio-X`!)*. |
| `questoes` · `questao_assuntos` | `codigo` (`UNIQUE(concurso_id, codigo)`), `concurso_id`, `banca_id`, `edital_id`, `categoria_origem` (`cacd_oficial`, `mesma_banca`, `inedita`), `ano`, `fase`, `caderno`, `questao_fonte`, `numero_item`, **`grupo_tronco VARCHAR NULL`** *(agrupa na UI/Simulado itens que compartilham o mesmo texto-base, charge ou tabela — ex.: `ID_Tronco` no Ativo `08` — evitando repetição visual na tela)*, **`tipo` (`certo_errado`, `multipla_escolha`)**, `texto_base`, `referencia_texto_base`, `comando`, `enunciado`, **`alternativas_me JSONB NULL`** *(array ordenado `[{"letra":"A","texto":"..."}, ...]` suportando nativamente 4 ou 5 opções `A–D`/`A–E`)*, **`imagens_media TEXT NULL`** *(caminhos relativos no Bucket S3 separados por `;`, ex.: `media_questoes/CACD_2019__CACD2019-IADES-MANHA-VIS01.png`)*, **`gabarito` (`C`, `E`, `A`, `B`, `D`)**, `comentario_legado`, `comentario_cirurgico`, `dificuldade SMALLINT (1–5)`, **`classificacao` (`nuclear_direta`, `aprofundamento`, `fronteira_transversal`)**, `exclusiva_simulado BOOLEAN`, `status_triagem`, `status_vigencia`, `anulada BOOLEAN`, `ativo BOOLEAN`, `versao INT DEFAULT 1`, índice GIN `to_tsvector('portuguese', unaccent(enunciado))` e índice composto `(concurso_id, ativo, anulada, exclusiva_simulado, categoria_origem, classificacao)` + índice em `grupo_tronco`. |
| `conteudos` · `conteudo_assuntos` · `midias` | `codigo` (`UNIQUE(concurso_id, codigo)`), `concurso_id`, `titulo`, `trilha` (`iniciante`, `avancado`), `duracao_estimada_min`, **`corpo_md TEXT`** *(Livro Vivo Onda 1)*, `status` (`rascunho/publicado/arquivado`). `midias` preparada para HLS Onda 2. |
| `flashcards_cartoes` | `id`, `concurso_id`, `assunto_id`, **`codigo` (`UNIQUE(concurso_id, codigo)` — `ID_Card`, ex.: `DI-1.A-FC01`)**, `ordem SMALLINT (1–18)`, `nivel_alvo` (`INICIANTE`, `AVANCADO`), `tipo_card`, `frente_pergunta TEXT`, `verso_resposta_direta TEXT`, `ancora_referencia TEXT`, `ativo BOOLEAN`. *(Alinhado 1:1 aos `360` TSVs / `6.480` cartões prontos!)* |
| `atualidades_dossies` · `atualidades_assuntos` | `codigo` (`UNIQUE(concurso_id, codigo)`), `concurso_id`, `semana_ref DATE`, `titulo`, `resumo`, `corpo_md TEXT`, `fontes_json JSONB`, `amostra_free BOOLEAN`, `status`. |
| `discursivas_questoes` | `id`, `concurso_id`, **`codigo` (`UNIQUE(concurso_id, codigo)` — `id_questao`, ex.: `CACD_2011_DIR_Q1`)**, `ano`, `banca`, `disciplina`, `rotulo_questao`, `tipo_tarefa`, `idioma_resposta`, `limite_oficial VARCHAR`, `valor_pontos NUMERIC(5,2)`, `assunto_principal_id`, `assuntos_secundarios_ids UUID[]`, `enunciado_oficial_verbatim TEXT`, `nota_atualizacao_2026 TEXT`, **`rubrica_analitica_nc JSONB`**, **`avaliacao_linguistica_banca JSONB`**, **`cinco_versoes_ancora JSONB`** *(nunca enviados ao cliente antes da correção!)*, `amostra_free BOOLEAN`, `ativo BOOLEAN`. *(Alinhado 1:1 aos `447` JSONs `Pacote_Banca_*.json` prontos e reutilizável para Redação TJSP/Vestibulares!)* |

### 3.2. Dados do Aluno, Estudo, Simulados, IA e Financeiro
| Tabela | Colunas Principais |
|---|---|
| `usuarios` · `contas` · `sessoes` · `perfis_estudo` | Better Auth (`papel: aluno/admin`, máx. 2 sessões aluno), `termos_versao_aceita`, `termos_aceito_em`, `boas_vindas_vista_em`, `modo_tela_inicial` (`descoberta`, `rotina`). `perfis_estudo` indexada por `(usuario_id, concurso_id) UNIQUE` para o mesmo aluno operar múltiplos concursos (CACD, TJSP, Vestibulares) sem colisão. |
| `dados_fiscais_usuario` | `usuario_id PK`, `cpf_ciphertext`, `cpf_hash_busca`, `nome_fiscal`, `cep`, `endereco_numero`, `telefone`, `asaas_customer_id`, `updated_at` (`AES-256-GCM`). |
| `base_conhecimento` · `base_conhecimento_eventos` · `conclusoes_aula` | Status único concluído/não concluído por `(usuario_id, assunto_id)` + auditoria de origem + leitura concluída de cada apostila. |
| `cronogramas` · `tarefas` · `tarefa_questoes` · `agenda_ausencias` · `feriados` | `concurso_id` explícito em `cronogramas` (1 cronograma ativo por `(usuario_id, concurso_id)`), `dias_semana SMALLINT[]` (`0..6`, Segunda a Segunda), `trilha_tempo_ref` (`iniciante`, `avancado`), `ritmo_mult NUMERIC(3,2)`, `horas_semana`, `data_final`, `organizacao`, `folhas_fora JSONB`, tarefas e continuações. |
| `respostas` · `sessoes_treino_livre` · `consumo_free` · `reportes_erro` | Histórico de respostas (`C/E` ou `A–E`) com índice composto `respostas(usuario_id, questao_id, created_at DESC)` para exclusão rápida (`< 5 ms`) no sorteio de questões não resolvidas; filtros JSONB dos 3 caminhos de treino livre; controle transacional das cotas Free em `consumo_free` escopado por `(usuario_id, concurso_id, recurso)` (impedindo vazamento de cota entre CACD e TJSP); reportes de erro. |
| `caderno_notas` · `caderno_erros` | `caderno_notas(id, usuario_id, concurso_id, assunto_id, origem_tipo, origem_id, trecho_selecionado TEXT NULL, ancora_posicao JSONB NULL, texto_md)` *(campos `trecho_selecionado` e `ancora_posicao` garantem que o grifo feito no Livro Vivo volte destacado visualmente ao reabrir a apostila)* · `caderno_erros(usuario_id, concurso_id, questao_id, assunto_id, origem_erro, qtd_erros, status [pendente/superado], ultimo_erro_em, superado_em)`. |
| `flashcards_progresso` | `(usuario_id, cartao_id) PK`, `stability`, `difficulty`, `reps`, `lapses`, `state`, `last_review_at`, `due_at`. |
| `simulados` · `simulado_itens` · `simulado_estatisticas` | `concurso_id`, `nivel` (`iniciante`, `avancado`), `min_participantes DEFAULT 30`, `simulado_free`, **`peso_acerto NUMERIC(4,2) DEFAULT 1.00`**, **`peso_erro NUMERIC(4,2) DEFAULT -0.25`** *(CACD usa `-0.25`; TJSP/Vestibulares usam `0.00`, eliminando regra hardcoded no código)*, `nota_corte DEFAULT 120.00`, `criterios JSONB`, `simulado_itens(simulado_id, questao_id, turno [1|2], ordem)`. |
| `realizacoes_simulado` · `respostas_simulado` | `(usuario_id, simulado_id) UNIQUE`, **`turno1_iniciado_em`, `turno1_expira_em`, `turno1_finalizado_em`, `turno2_iniciado_em`, `turno2_expira_em`, `turno2_finalizado_em`**, `finalizada_em`, `acertos`, `erros`, `brancos`, **`nota_liquida NUMERIC(6,2)`**, `erros_importados_caderno BOOLEAN`. |
| `ia_idiomas_estado` · `ia_interacoes_log` · `discursivas_submissoes` | Estado vivo por `(usuario_id, concurso_id, frente)` (`diagnostico_concluido`, `tijolo_atual`, `rodadas_limpas`, `lista_viva_json`, `interacoes_free_usadas [0..4]`, `interacoes_mes_usadas`, `mes_ref`); telemetria completa de tokens/custo `ia_interacoes_log`; histórico e notas das discursivas em `discursivas_submissoes` (contador vitalício de degustação `COUNT(*) WHERE is_degustacao_free = true <= 2` por concurso). |
| `planos_precos` · `parcelamento_acrescimos` · `vouchers` · `voucher_usos` | `concurso_id` explícito em `planos_precos` e `vouchers` (isolando planos e cupons por concurso), `produto_codigo` (Passaportes + 10 Avulsos), `preco_vista_centavos`, **`preco_12x_fixo_centavos INT NULL`** *(para cravar `.90` exato!)*, `parcelas_max SMALLINT`; tabela percentual `2x–12x`; vouchers de uso único. |
| `assinaturas` · `simulados_avulsos_comprados` · `pagamentos` · `webhook_eventos` | Suporta Passaportes e múltiplos Módulos Avulsos ativos por `(usuario_id, concurso_id)`; `simulados_avulsos_comprados(usuario_id, simulado_id, pagamento_id)`; `pagamentos` com rastreabilidade Asaas e idempotência por `evento_id`. |
| `alertas` · `alerta_vinculos` · `alerta_leituras` · `nps_*` · `eventos_produto` · `configuracoes` · `auditoria` · `importacoes` · `pedidos_lgpd` · `ajuda_*` | Suporte operacional completo, auditoria de ações Admin (incluindo log de retificações de gabarito `RN-023` com `gabarito_anterior` e `versao`) e fila LGPD. |

### 3.3. Diretrizes Obrigatórias para o Seeder / Importação (`packages/db/seed` e `worker`)
1. **Idempotência total por `UPSERT`:** Todo *seed* ou reimportação deve fazer `UPSERT` por `(concurso_id, codigo)` (nunca `TRUNCATE`), preservando FKs de `respostas`, `caderno_erros`, `flashcards_progresso` e `realizacoes_simulado`.
2. **BOM UTF-8 e ordem hierárquica em `01_Edital_e_RaioX\`:** O parser deve remover eventual BOM UTF-8 (`\uFEFF`) da primeira coluna e inserir `assuntos` em ordem crescente de `nivel_arvore` (`1 → 2 → 3`) para resolver `pai_codigo → pai_id`.
3. **Normalização de `alternativas_me` e `Gabarito` (`04` e `08`):** Converter o texto das alternativas do CSV de Múltipla Escolha (`"A. ... B. ... C. ... D. ... E. ..."`) para o array estruturado `[{"letra":"A","texto":"..."}, ...]` em `alternativas_me JSONB`; nos TSVs do Ativo `08`, normalizar `CERTO → C` e `ERRADO → E`, mapear `ID_Tronco → grupo_tronco` e gravar `exclusiva_simulado = false` no banco de `2.082` inéditas e `exclusiva_simulado = true` nos arquivos `SIMULADO_01_*`.
4. **Índices obrigatórios antes do primeiro lote de usuários:** Criar na migration inicial os índices compostos `questoes(concurso_id, ativo, anulada, exclusiva_simulado, categoria_origem, classificacao)`, `questoes(grupo_tronco)`, `respostas(usuario_id, questao_id, created_at DESC)` e `caderno_erros(usuario_id, concurso_id, status)`.

## 4. Catálogo Completo de APIs (`/api/v1/...`)

- **Autenticação & Perfil:** `GET/POST /api/auth/*` · `POST /api/v1/boas-vindas/vista` · `GET /api/v1/inicio` · `POST /api/v1/lgpd/exclusao`
- **Raio-X, Base de Conhecimento & Apostilas Livro Vivo:** `GET /api/v1/raiox` · `GET /api/v1/raiox/subtopicos/{id}` · `PUT /api/v1/conhecimento/{assuntoId}` · `GET /api/v1/apostilas/{id}` · `POST/DELETE /api/v1/apostilas/{id}/conclusao`
- **Cronograma & Agenda:** `GET/PUT /api/v1/cronograma/configuracao` · `POST /api/v1/cronograma/previa` · `GET /api/v1/cronograma` · `GET/POST/DELETE /api/v1/agenda/ausencias` · `GET/POST /api/v1/tarefas/{id}`
- **Questões & Treino Livre:** `GET /api/v1/questoes/{id}` · `POST /api/v1/questoes/{id}/respostas` · `POST /api/v1/questoes/{id}/reportes` · `GET /api/v1/questoes/busca` · `POST /api/v1/treinos-livres`
- **Simulados (2 Turnos):** `GET /api/v1/simulados` · `POST /api/v1/simulados/{id}/turno/{1|2}/iniciar` · `PUT /api/v1/simulados/realizacoes/{id}/respostas` · `POST /api/v1/simulados/realizacoes/{id}/finalizar` · `GET /api/v1/simulados/realizacoes/{id}/resultado`
- **Novos Módulos Kofi (`REQ-032..036`):**
  - `GET/POST/DELETE /api/v1/caderno/notas` · `GET /api/v1/caderno/erros` · `POST /api/v1/caderno/erros/revanche`
  - `GET /api/v1/flashcards/hoje` · `GET /api/v1/flashcards/assunto/{assuntoId}` · `POST /api/v1/flashcards/{cartaoId}/revisar`
  - `GET /api/v1/atualidades` · `GET /api/v1/atualidades/{codigo}`
  - `GET /api/v1/laboratorio-idiomas/{frente}` · `POST /api/v1/laboratorio-idiomas/{frente}/interagir` · `GET /api/v1/laboratorio-idiomas/{frente}/relatorio.docx`
  - `GET /api/v1/discursivas` · `POST /api/v1/discursivas/{id}/corrigir` · `GET /api/v1/discursivas/historico`
- **Checkout, Assinaturas, Alertas, NPS & Ajuda:** `POST /api/v1/checkout/simular` · `POST /api/v1/checkout/pagar` · `POST /api/v1/checkout/upgrade` · `GET /api/v1/assinaturas/minhas` · `POST /api/v1/assinaturas/{id}/arrependimento` · `POST /api/webhooks/asaas` · `GET/POST /api/v1/alertas/*` · `POST /api/v1/nps` · `GET/POST /api/v1/ajuda/*`
- **Admin (`/api/v1/admin/...`):** `auth`, `admins`, `concursos`, `bancas`, `editais`, `assuntos`, `questoes`, `conteudos`, `flashcards`, `atualidades`, `discursivas`, `simulados`, `alertas`, `alunos`, `lgpd`, `planos`, `vouchers`, `nps`, `metricas`, `configuracoes`, `feriados`, `ajuda`, `auditoria`.

## 5. Edge Cases Críticos Resolvidos

| Situação | Comportamento Obrigatório |
|---|---|
| Duplo clique em resposta / submissão de IA | Chave de idempotência + lock por usuário (`consumo_free` / `ia_idiomas_estado`) em transação |
| Aluno Free faz Simulado `#01` hoje e assina Passaporte amanhã | Webhook Asaas enfileira job automático de importação retroativa dos erros daquele simulado para `caderno_erros` |
| Assinante `Iniciante` tenta usar Discursivas 2ª Fase | Verifica cota vitalícia de `2` correções por `usuario_id`; a partir da 3ª abre Upgrade Proporcional (`REQ-030`) |
| Queda de internet durante Turno 1 ou 2 do Simulado | Fila local no navegador + servidor aceita envio até `expira_em + 5 s`; cron de 1 min encerra turnos vencidos |
| Timeout / erro 503 da API Gemini | Retry automático exponencial (até 2x) sem debitar cota do aluno; se persistir, mensagem limpa `"Tente novamente em instantes"` sem perda do texto digitado |
| Aluno tenta *prompt injection* em Idiomas/Discursivas | Validação Zod de tamanho (`1.200`/`6.500` chars) + delimitação rígida da entrada do aluno em XML tags dentro da Camada 4 + saída forçada via JSON Schema Gemini |
| Webhook Asaas duplicado ou fora de ordem | Idempotência por `evento_id` único + confirmação do status na API Asaas + conciliação diária (`NFR-014`) |

---

# Parte 4 — Fechamento 100% das Lacunas (`L1–L10`) & Inventário de Arquivos de Carga

## 1. Status Final das Antigas Lacunas (`10/10` Resolvidas ou em Execução Final)
- **`L1` (Jurídico/LGPD):** **Fechado** (`Juridico_Kofi\01_Termos_de_Uso_Kofi.md`, `02_Politica_de_Privacidade_LGPD_Kofi.md`, `03_Politica_de_Reembolso_Kofi.md` — `v1.1` com aceite no cadastro e checkout).
- **`L2` (Landing Page):** **Fechado** (`04_Prototipo_Interativo_Kofi_CACD_ABRA_AQUI.html`).
- **`L3` (Prazo & Escopo):** **Fechado** (Onda 1 em `15–20/01/2027` com corte `P0`/`P1`; vídeo isolado na Onda 2 Fev/2027).
- **`L4` (Transferência Internacional Railway):** **Fechado** (cláusula expressa na Política LGPD `v1.1` + DPA Railway).
- **`L5` (Custo tráfego de vídeo):** **Fechado p/ Onda 1** (Livro Vivo em Markdown/HTML tem banda irrisória).
- **`L6` (Incidência & Enums):** **Fechado** (`02_Dicionario_Tecnico_L6_Incidencia_e_Enums.md` + novo enum de 3 valores `classificacao`).
- **`L7` (Inéditas `2.082` + `2 × 240` Simulados `#01`):** **Fechado e Certificado (`100%` Juiz Cego Neon XHigh)** — `Seed_Producao_Kofi_PostgreSQL\08_Monstro_Olimpico_Ineditas_e_Simulados_2562\` (`2.562` itens prontos para importação).
- **`L8` (Preços e Parcelamento `.90`):** **Fechado** (Passaportes + 10 Módulos Avulsos + `preco_12x_fixo_centavos`).
- **`L9` (Diferencial Claro do Avançado):** **Fechado** (`17` Simulados Avançados + `447` Discursivas 2ª Fase com IA).
- **`L10` (Estorno Parcial de Cartão):** **Eliminado pela raiz** pela Opção A Jurídica (estorno 100% até 7 dias; licença anual definitiva a partir do 8º dia).

## 2. Inventário Exato de Arquivos Prontos no Repositório para Seed no PostgreSQL (`Seed_Producao_Kofi_PostgreSQL\`)
*(Guia detalhado de mapeamento e carga em `Seed_Producao_Kofi_PostgreSQL\README_SEED_CTO_JULIO.md`)*
1. **Árvore do Edital + Bibliografias + Incidências (`654` registros · `389` Subtópicos de Estudo):** `Seed_Producao_Kofi_PostgreSQL\01_Edital_e_RaioX\assuntos_arvore_kofi_cacd_2026_v2.csv`.
2. **Banco de Questões Oficiais (`14.224` itens = `13.449` C/E + `775` ME) + Bucket `media_questoes\` (`67` PNGs):** `Seed_Producao_Kofi_PostgreSQL\04_Banco_Questoes_Oficiais_14224\questoes_kofi_certo_errado_13449_v2.csv` + `questoes_kofi_multipla_escolha_775_v2.csv` + pasta `media_questoes\` (`130` questões visuais ligadas pela coluna `imagens_media`, já com enum de 3 valores em `classificacao`).
3. **720 Apostilas Originais (Markdown):** `Seed_Producao_Kofi_PostgreSQL\03_Apostilas_Livro_Vivo_720\Iniciante\` (`360`) + `Avancada\` (`360`).
4. **6.480 Flashcards FSRS (`360` baralhos × `18`):** `Seed_Producao_Kofi_PostgreSQL\05_Flashcards_FSRS_6480\flashcards_kofi_fsrs_6480_consolidado.tsv` + `Por_Subtopico_360\`.
5. **447 Questões Discursivas Oficiais `2011–2026`:** `Seed_Producao_Kofi_PostgreSQL\06_Discursivas_2aFase_447\Pacotes_JSON\` + `Espelhos_MD\`.
6. **5 System Cores IA (Zero-Prompt Exposto no Cliente):** `Seed_Producao_Kofi_PostgreSQL\07_Prompts_Backend_IA_Kofi\01..05_SYSTEM_CORE_*_JSON.md`.
7. **Monstro Olímpico Certificado (`2.562` Inéditas `C/E`):** `Seed_Producao_Kofi_PostgreSQL\08_Monstro_Olimpico_Ineditas_e_Simulados_2562\BANCO_2082_INEDITAS_OFICIAL.tsv` (`2.082` para o banco, garantindo piso `>= 20` nos `381` subtópicos TPS) + `SIMULADO_01_AVANCADO_240_ITENS_OFICIAL.tsv` + `SIMULADO_01_INICIANTE_240_ITENS_OFICIAL.tsv`.
8. **Arquitetura e Tabelas de Roteamento de Idiomas & Literatura IA:** `PRD\Entrega_Final_Julio_PRD_Kofi_v2_1\02_Arquitetura_Tijolos_Idiomas_Literatura_Kofi_v2.docx`.
