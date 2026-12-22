# Como aplicar a tlc-spec-driven no Kofi CACD

Este arquivo **complementa** as referências da `tlc-spec-driven` (`specify.md`, `design.md`, `tasks.md`,
`implement.md`, `validate.md`). Leia a referência da tlc da fase primeiro e depois a seção correspondente aqui.

## 1. Auto-sizing no Kofi

Use a tabela da tlc, com estas regras a mais:

| A feature toca em… | Tamanho mínimo |
|---|---|
| Pagamento, checkout, webhook Asaas, reembolso, upgrade, vouchers | **Complex** |
| Controle de acesso (`podeAcessar`), cotas Free, planos | **Large** + Discuss |
| IA (Idiomas, Discursivas), custos e tetos | **Large** + Discuss |
| Simulado (turnos, cronômetro, nota, benchmark) | **Large** + Discuss |
| Antipirataria, LGPD, dados fiscais, sessões | **Large** + Discuss |
| Importação em massa (CSV, TSV, JSON) | **Large** |
| Ajuste visual, texto, componente isolado sem regra | pode ser Small |

Um REQ grande (REQ-004 Cronograma, REQ-011 Checkout, REQ-036 Discursivas) vira **várias features**,
uma por fluxo que se entrega sozinho. A tlc proíbe feature grande demais para uma janela.

## 2. Pasta da feature e IDs de requisito

**Pasta:** `.specs/features/req-<nnn>[letra]-<slug>/`
Exemplos: `req-006-resolucao-questoes`, `req-004a-cronograma-assistente`, `req-004b-cronograma-recalculo`.

**IDs dos critérios** (formato da tlc, `CATEGORIA-NN`). Use sempre o prefixo do REQ:

| REQ | Prefixo | REQ | Prefixo |
|---|---|---|---|
| 001 Login Google + LGPD | `AUTH` | 015 Auth Admin | `ADMAUTH` |
| 002 Boas-Vindas | `BOAS` | 016 Multi-concurso | `CONC` |
| 003 Tela Inicial | `INICIO` | 017 Árvore de Assuntos | `ARVORE` |
| 004 Cronograma | `CRONO` | 018 Importação de Questões | `IMPQ` |
| 005 Base de Conhecimento | `CONHEC` | 019 Apostilas e importadores | `CONTEUDO` |
| 006 Resolução de Questões | `QUEST` | 020 Simulados (Admin) | `SIMADM` |
| 007 Raio-X e Livro Vivo | `RAIOX` | 021 Alertas (Admin) | `ALERTADM` |
| 008 Treino Livre | `TREINO` | 022 Alunos, cortesias, LGPD | `ALUNOS` |
| 009 Simulados | `SIM` | 023 Planos e vouchers | `PLANOS` |
| 010 Pós-Simulado | `POSSIM` | 024 NPS (Admin) | `NPSADM` |
| 011 Destravamento e Checkout | `CHECKOUT` | 025 Métricas | `METRICAS` |
| 012 Minha Assinatura | `ASSIN` | 026 Configurações | `CONFIG` |
| 013 NPS | `NPS` | 027 Bancas e Editais | `EDITAL` |
| 014 Alertas | `ALERTA` | 028 Central de Ajuda | `AJUDA` |
| 029 Controle de Acesso | `ACESSO` | 031 Feriados | `FERIADO` |
| 030 Upgrade | `UPGRADE` | 032 Cadernos | `CADERNO` |
| 033 Flashcards | `FLASH` | 034 Atualidades | `ATUAL` |
| 035 Idiomas e Literatura | `IDIOMA` | 036 Discursivas | `DISC` |

Features diferentes do mesmo REQ continuam a numeração (`CRONO-01..08` na 004a, `CRONO-09..` na 004b).

**Nome dos testes:** ID primeiro, descrição em português.
`it('SIM-04 deve anular 1 acerto a cada 4 erros', ...)`

## 3. Fontes, perguntas e o que já está decidido

**`## Sources` da spec** sempre inclui:
- `docs/engenharia/PRD_Kofi_CACD_v2.1.md` — REQ-xxx, RN-xxx, NFR-xxx que a feature cumpre.
- `docs/engenharia/dominio-kofi.md` quando usar números ou planos.

**A PRD é uma fonte que vincula.** Valores, regras, textos de botão e de mensagem, limites e preços da PRD
são fatos: vão direto para os critérios, sem perguntar. Textos literais entram caractere por caractere.
Mudar algo que a PRD define é decisão do dev: pergunte com sua recomendação, registre a resposta em
`## Answers`, crie um `AD-NNN` e uma linha em `## Differences from the source`.

**Protótipo visual.** O arquivo `04_Prototipo_Interativo_Kofi_CACD_ABRA_AQUI.html` (lacuna L2 da PRD) é uma
captura que vincula para as telas que ele desenha. Exporte cada estado para `captures/` como a tlc pede.
Telas que o protótipo não desenha recebem critérios de **resultado** (o que o aluno vê e faz), e o layout
segue o design system do Kofi (`front-*.md`).

**Discuss: pergunte só o que a PRD não decide.** Exemplos do que costuma faltar: estados vazios, texto
de erro que a PRD não traz, comportamento em telas pequenas, ordem padrão de listas, o que acontece em
concorrência ou repetição.

**Regras de acesso viram critérios.** Toda feature com conteúdo protegido tem critérios para cada plano
envolvido (Free dentro da cota, Free fora da cota, Passaporte Iniciante, Passaporte Avançado, Avulso),
seguindo a matriz da PRD (REQ-029).

## 4. Lista-base de "Must never" do Kofi

Quando a tlc perguntar "o que nunca pode acontecer?", proponha como recomendação os itens que se aplicam:

| Área | Nunca pode acontecer |
|---|---|
| Acesso | Aluno acessar conteúdo de um plano que não tem; login de aluno acessar `/admin` |
| Antipirataria | Gabarito, comentário ou link da apostila chegar ao navegador antes da resposta; enunciado de `cacd_oficial` chegar ao Free |
| IA | Prompt, ficha de tijolo, rubrica ou âncora chegar ao navegador; cota debitada numa chamada que falhou |
| Simulado | Item `exclusiva_simulado` aparecer no treino; resposta aceita depois de `expira_em + 5 s`; segunda realização do mesmo simulado; gabarito antes de `finalizada_em` |
| Pagamento | Licença ativada sem webhook confirmado; cobrança ou ativação duplicada por webhook repetido; reembolso fora da regra de 7 dias sem ação do Admin |
| Dados | CPF, endereço, cartão ou texto do aluno em log; dado de cartão persistido |
| Histórico | Volta ao Free apagar respostas, caderno, flashcards ou simulados |
| Base de Conhecimento | Acerto ou erro em questão alterar o status de conclusão |

Cada linha aceita vira um `N<n>` com o ID do critério cujo teste falha se acontecer. No Design, o
mecanismo vem de `references/backend.md` (ex.: `podeAcessar`, paginação antipirataria, `evento_id` único).

## 5. External behavior

Asaas, Gemini, Google OAuth e Resend/SES são comportamento externo. A tlc exige cada linha **verificada**
(uma linha `assumed` bloqueia). Verifique na documentação oficial e cite o link. Em caso de dúvida, diga
que não confirmou. Nunca invente um campo de API.

## 6. Tasks: Testing do Kofi

Na primeira feature, a tlc escreve `## Testing` em `.specs/STATE.md`. Proposta para o Kofi (**confira os
comandos no `package.json` antes**; a tlc proíbe inventar comando):

| Camada | Tipo | Profundidade | Local | Comando (exemplo) |
|---|---|---|---|---|
| `packages/core` | unitário | todos os ramos, 1:1 com critérios, cobertura ≥ 80% | `*.test.ts` ao lado | `pnpm --filter @kofi/core exec vitest run --reporter=verbose <arquivos>` |
| `apps/web/servidor` + `db/consultas` | integração com Postgres de teste | caminho feliz, borda e erro | `*.integration.test.ts` | `pnpm --filter web exec vitest run --reporter=verbose <arquivos>` |
| Route handlers | integração | status, contrato Zod, acesso por plano | `route.test.ts` | idem |
| Componentes com lógica | Vitest + Testing Library | estados e interações | `*.test.tsx` | idem |
| Fluxos críticos | Playwright e2e | login, questão, simulado, checkout Pix, bloqueio Free | `apps/web/e2e/` | `pnpm --filter web exec playwright test --reporter=list <arquivos>` |
| Schema e config | nenhum | só o build | — | — |

**`**Build**:`** do Kofi: `pnpm lint; pnpm typecheck; pnpm test; pnpm jscpd; pnpm knip` (ajuste aos scripts reais).
Se `jscpd` ou `knip` falharem por problemas que já existiam antes da feature, pare e mostre ao dev: a
saída é a linha de base num `chore` separado (`padroes-de-codigo.md` §8), nunca apagar código antigo.

Os repórteres `verbose` (Vitest) e `list` (Playwright) imprimem o nome de cada teste, o que o
`check_proofs.py` precisa para achar os IDs.

**Slices verticais.** A S1 atravessa todas as camadas (contrato → core → consulta → serviço → rota → tela)
no caminho mais fino. Nunca uma slice "só backend" seguida de outra "só frontend".

## 7. Validate com dois desenvolvedores

- O Verifier da tlc é sempre um agente que não escreveu o código.
- Se a ferramenta não tiver sub-agentes (modo standalone da tlc), prefira que o **agente do outro dev**
  rode o `validate.md` da tlc em sessão nova sobre o `HEAD` da branch. Assim, o Claude Code verifica as
  features do Antigravity e vice-versa. Registre quem verificou no relatório.
- Só abra o PR depois de `validate_verification.py` sair com 0.

## 8. `.specs/` no Git, entre duas pessoas

- `.specs/` é versionado. Cada feature tem um dono; só ele edita a pasta da feature.
- `.specs/STATE.md` é compartilhado. Antes de acrescentar um `AD-NNN`: `git pull`, use o próximo número
  livre e faça commit desse acréscimo logo (commit `docs(specs): registra AD-NNN ...`) para evitar dois
  `AD` com o mesmo número.
- Decisões que valem para o projeto todo e já estão nos docs desta skill (bibliotecas, design system,
  camadas) **não** viram `AD`: o AD só registra decisão nova que passa no teste de três perguntas da tlc.
- `## Handoff` do `STATE.md` é pessoal de quem pausou. Ao retomar, confira de quem é.
