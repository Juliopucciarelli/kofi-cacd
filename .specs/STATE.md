# STATE

## Testing

> De `.claude/skills/kofi-cacd/references/processo-tlc.md` §6, `docs/engenharia/padroes-de-codigo.md` §10 e NFR-012. Os comandos nascem na `req-000a-fundacao` (S1 e S2); confirmados pelo dono com a aprovação das tasks dessa feature.

| Code layer | Test type | Depth | Location | Command |
| --- | --- | --- | --- | --- |
| `packages/core` | unitário | todos os ramos, 1:1 com os critérios, cobertura de linhas ≥ 80% | `*.test.ts` ao lado do código | `pnpm exec vitest run --project unidade --reporter=verbose <arquivos>` |
| `packages/contracts`, `packages/integracoes`, regras de `apps/worker` sem banco | unitário | ramos dos critérios | `*.test.ts` ao lado | idem |
| `packages/db/src/consultas`, `apps/web/servidor`, jobs, migrations e seed | integração com `kofi_test` | caminho feliz, borda e erro | `*.integration.test.ts` ao lado | `pnpm exec vitest run --project integracao --reporter=verbose <arquivos>` |
| Route handlers (`app/api/**/route.ts`) | integração, chamando o handler exportado com `Request` | status, contrato Zod, papel e acesso por plano | `route.integration.test.ts` | idem |
| Componentes com lógica | Vitest + Testing Library | estados e interações | `*.test.tsx` | `pnpm exec vitest run --project unidade --reporter=verbose <arquivos>` |
| Fluxos críticos | Playwright e2e | login, questão, simulado, checkout Pix, bloqueio Free | `apps/web/e2e/` | a partir da `req-000c` |
| Configuração de ferramentas (lint, CI, cobertura) | teste que roda a ferramenta sobre um arquivo de exemplo em `ferramentas/exemplos/` | o caso que deve falhar e o que deve passar | `ferramentas/*.test.ts` | projeto `unidade` |

`pnpm test` roda os projetos `unidade` e `integracao`; é o comando da CI. Os testes de integração rodam em série (`fileParallelism: false`) porque compartilham `kofi_test`.

## Decisions

### AD-001
- **Decision**: Todo `id` UUID é gerado pela aplicação em versão 7 (`@default(uuid(7))` no Prisma, `gerarId()` de `@kofi/core` em SQL e seeds); nenhuma coluna `id` tem DEFAULT no banco.
- **Reason**: O roteiro (item 25) aprovou v7 pela aplicação, e o dono pediu tirar o DEFAULT v4 (req-000a, Q2) para nenhum insert gerar v4 sem perceber.
- **Trade-off**: `INSERT` por SQL sem `id` falha; importadores e scripts precisam chamar `gerarId()`.
- **Status**: active

### AD-002
- **Decision**: Aluno e admin são contas separadas: o Better Auth roda com o vínculo de contas desligado (`accountLinking.enabled: false`, implícito e por `/link-social`), `rotaAluno` recusa admin e `rotaAdmin` recusa aluno.
- **Reason**: O dono escolheu recusar login Google com e-mail de conta existente (req-000a, Q3), para um login Google nunca entrar numa conta admin.
- **Trade-off**: Quem é admin e quer estudar precisa de outro e-mail.
- **Status**: active

### AD-003
- **Decision**: Os pacotes do monorepo compilam com `tsc -b` (project references) para `dist/`, consumidos por web, worker e testes.
- **Reason**: Escolha do dono (req-000a, Design). Caminho previsível, sem biblioteca nova e sem depender do type stripping do Node com o client gerado do Prisma 7.
- **Trade-off**: Um passo de build (ou `tsc -b --watch`) antes de rodar o worker.
- **Status**: active

### AD-004
- **Decision**: Todo rate-limit (login do Better Auth e rotas `/api/v1`) usa um único contador atômico no Postgres (`limites_requisicao`, função `consumirLimite`), com limites em `configuracoes`.
- **Reason**: Sem Redis (PRD) e com mais de uma instância possível no Railway; o dono aprovou a tabela (req-000a, Q2).
- **Trade-off**: Uma escrita no banco por requisição limitada; limpeza diária pelo job `limites.limpar`.
- **Status**: active

### AD-005
- **Decision**: O design system do Kofi usa a paleta Petróleo, Esmeralda e Areia e as fontes Source Sans 3 (interface e Livro Vivo) e Source Serif 4 (títulos principais), com tokens em português no `@theme` do Tailwind v4, conforme `.agents/skills/kofi-cacd/references/front-design-system.md`. Substitui o teal `#14796f`, navy `#123a46`, gold `#c89b3c` e a Inter que a PRD v2.1 citava.
- **Reason**: Premissas de design do dono (2026-12-22), que chamou a troca de "decisão definitiva". Tons abaixo do WCAG AA foram escurecidos com a aprovação dele.
- **Trade-off**: O protótipo `04_Prototipo_Interativo_Kofi_CACD_ABRA_AQUI.html` segue com as cores antigas e não serve mais de referência de cor; vale para fluxo e conteúdo.
- **Status**: active

### AD-006
- **Decision**: Toda a interface, aluno e Admin, é desktop-first: o estilo base é o do desktop (1280–1440px), adaptado para baixo com `max-lg:` e `max-md:`, como em `front-design-system.md` §7. A área do aluno continua funcionando a partir de 360px, sem rolagem horizontal e com alvos de 44×44px em telas de toque.
- **Reason**: Pergunta "Responsividade (pergunta 21 do roteiro)" na req-000b; o dono escolheu "Desktop-first em tudo" em vez de seguir a NFR-015 da PRD, que pede a área do aluno mobile-first.
- **Trade-off**: O desenho e a validação começam no desktop; o celular é adaptação, e cada tela do aluno precisa de conferência explícita em 360px.
- **Status**: active

### AD-007
- **Decision**: A casca do aluno segue as premissas de design do dono (`front-componentes-e-layout.md` §9), não o protótipo: menu lateral plano com 10 itens (Tela Inicial, Raio-X do Edital, Cronograma, Questões, Simulados, Flashcards, Idiomas & Lit IA, Discursivas IA, Atualidades, Meu Caderno), sem grupos e sem os itens próprios "Apostilas" e "Mapa de Incidência"; barra superior só com o que já funciona (logo e menu do avatar com "Sair").
- **Reason**: Na req-000b, à pergunta "Menu do aluno", o dono escolheu "Os 10 do DESIGN.md"; à pergunta "Barra superior", escolheu "Só o que funciona". Apostilas e incidência ficam dentro do Raio-X.
- **Trade-off**: Quem conhece o protótipo procura Apostilas no menu e encontra no Raio-X.
- **Status**: active

### AD-008
- **Decision**: O Manual da Marca Kofi v1.0 (dezembro de 2026) é a fonte da identidade visual. Os tons que o design system escureceu para o WCAG AA continuam (`areia-700` `#7E7242`, `terracota` `#B26135`, `aviso` `#9A6613`, `grafico-3` `#9C9470`, botão primário em `esmeralda-700`); os tons do manual valem para preenchimento, ícone grande e barra de progresso. A barra superior da área logada usa o logo horizontal oficial "Kofi | Concursos" (`apps/web/public/marca/kofi-concursos-horizontal.png`) com 32px de altura.
- **Reason**: Diante das divergências de contraste e do logo, o dono respondeu: "Mantém os tons ajustados, segue com a logo em anexo".
- **Trade-off**: Peças fora do sistema que copiarem os tons do manual terão cor um pouco diferente das telas. O ícone do PWA segue o monograma provisório (Q5 da req-000b) até chegar o símbolo em alta resolução.
- **Status**: active

### AD-009
- **Decision**: A plataforma tem tema claro e tema escuro, para aluno e admin. O escuro tem base Petróleo (fundo `#0B282E`), com Esmeralda e acentos clareados até passar no WCAG AA. O tema segue o `prefers-color-scheme` do sistema até o usuário escolher "Claro", "Escuro" ou "Sistema" no menu da conta; a escolha fica no `localStorage` do navegador, e um script no `<head>` aplica o tema antes da primeira pintura. Entra na req-000b.
- **Reason**: O dono pediu modo claro e escuro e respondeu: "Já na req-000b (Recomendado)", "Sistema + manual (Recomendado)", "No navegador (Recomendado)", "Petróleo (Recomendado)". Substitui a linha "Só modo claro na Onda 1" do design system e diverge do Manual da Marca v1.0, que põe a área logada em branco.
- **Trade-off**: Cada cor nova precisa de dois valores e passa pelo teste de contraste nos dois temas. A escolha vale por aparelho, não pela conta.
- **Status**: active

### AD-010
- **Decision**: `consumo_free` é o único contador que decide as cotas da degustação Free, inclusive Teste de Nível e rodadas de Idiomas e correções de Discursivas, sempre por `garantirAcesso` ou `reservarCota` de `apps/web/servidor/acesso` (req-029). `ia_idiomas_estado.interacoes_free_usadas`, `ia_idiomas_estado.diagnostico_concluido` e `discursivas_submissoes.is_degustacao_free` podem ser gravados para informar, mas nenhuma regra de acesso os lê.
- **Reason**: O roteiro põe as cotas em `consumo_free`, escritas pela `029` e usadas sem alteração por `006`, `007b`, `033`, `034` e `036a` (`roteiro-onda-1.md` §4); a leitura a frio da req-029 (R6) mostrou que o schema traz outros contadores, e duas fontes divergiriam sobre quanto resta.
- **Trade-off**: As features de IA (`035a`, `036b`) não podem consultar a cota pelos campos próprios de suas tabelas; quem precisar mostrar o saldo lê `consumo_free`.
- **Status**: active

### AD-011
- **Decision**: Um único desenvolvedor faz todas as features, com o Claude Code, e todo commit vai direto na `main`, sem branch por feature nem PR. A divisão entre Dev A e Dev B, a aprovação cruzada de seções do `design.md` e a verificação pelo agente do outro dev deixam de existir; `docs/engenharia/colaboracao.md` vira `fluxo-de-trabalho.md`.
- **Reason**: O dono decidiu em 2026-12-23: "Por hora, quero que todo o commit seja feito direto na main, não precisa criar novas branches para cada feature." e "Não vamos mais desenvolver em 2 desenvolvedores. Agora, tudo será desenvolvido pelo Dev A."
- **Trade-off**: Sem PR, não há uma revisão no GitHub antes do código chegar à `main`; o Verifier da tlc e o gate `validate_verification.py` continuam sendo a revisão de cada feature. As linhas `**Aprovado por Dev B**` das features já feitas ficam como registro histórico.
- **Status**: active

### AD-012
- **Decision**: Rota de API sem sessão usa um terceiro wrapper, `rotaPublica`, em `apps/web/servidor/rotas/rota.ts`, com o mesmo pipeline de `rotaAluno`/`rotaAdmin` (entrada Zod, `ErroDominio`, `x-request-id`, log, saída Zod) e limite por IP no lugar da sessão. Primeira rota: aceite de convite de admin (req-015).
- **Reason**: O dono escolheu em 2026-12-23 "Criar rotaPublica (Recomendado)" no Design da req-015.
- **Trade-off**: Toda rota pública fica exposta sem identidade; o limite por IP (`limite_login_por_minuto`) e o token na URL são a única barreira, então cada rota pública nova precisa de um motivo no design.
- **Status**: active

### AD-013
- **Decision**: A `req-028a-landing-legal-faq` sai da fila do M1, sem data: a landing do protótipo e o FAQ estático ficam para depois. As páginas públicas de Termos de Uso, Política de Privacidade e Política de Reembolso entram na `req-001-login-google-lgpd`, com o texto dos `.docx` v1.1 copiado como está e os campos de razão social, CNPJ e data de lançamento ainda em aberto. Quando a landing voltar, o bloco "Assistir tour de boas-vindas" fica escondido até a REQ-002 trazer o vídeo.
- **Reason**: No Specify da req-028a, em 2026-12-23, o dono respondeu "Pular requisito de FAQ por agora.", "Pular o site por enquanto, vamos focar no sistema.", "Esconder até a REQ-002 (Recommended)" e, sobre o jurídico, "Entram na req-001 (Recommended)". O aviso legal do login (REQ-001) precisa de páginas para onde apontar.
- **Trade-off**: Até a landing existir, `/` continua sendo o placeholder e ninguém chega à plataforma por um site público. A `028b` continua dependendo da `028a`.
- **Status**: active

### AD-014
- **Decision**: A faixa de incidência A–D de cada subtópico vem pronta do CSV do Raio X (`faixa_incidencia_ref`, só as letras `A`, `B`, `C` ou `D`) e não é calculada. Subtópico sem faixa não é importado. A `vw_atlas` passa a expor a faixa gravada no subtópico, no lugar do cálculo por incidência acumulada (A 40%, B 60%, C 75%, D restante) da REQ-017. A questão sempre usa a faixa do subtópico a que está ligada. Na tela, A é "Muito Alta", B "Alta", C "Média" e D "Complementar".
- **Reason**: No Specify da req-017a, em 2026-12-24, o dono respondeu "As faixas dos sub-tópicos devem ser definidas no CSV de importação, a a faixa das questões também. Nao permitir importar sub tópicos sem faixa de incidência. Sempre usar a faixa do sub-tópico na faixa da questão." e, sobre o formato, "Usar A, B, C ou D, porém no front usar os nomes \"Muito Alta\", \"Alta\", \"Média\" e \"Complementar\"". Antes, à pergunta sobre onde mora a faixa, escolheu "No subtópico; a questão herda (Recommended)".
- **Trade-off**: A faixa deixa de acompanhar a incidência sozinha: uma prova nova só muda as faixas quando o CSV for reimportado com as letras revistas. O CSV atual traz rótulos de texto na coluna e precisa ser convertido para A–D antes da carga.
- **Status**: active

### AD-015
- **Decision**: A ferramenta do Admin que importa o edital se chama "Raio X", sempre com essa grafia. A página é `/admin/raiox`, a API é `/api/v1/admin/raiox/importacoes`, o item do menu é "Raio X", o campo é "CSV do Raio X" e a auditoria mostra "Importação do Raio X iniciada", "Importação do Raio X concluída" e "Importação do Raio X falhou". O código segue o nome: pastas `raiox`, funções e componentes `RaioX`, fila `raiox.importar`. Ficam como estão: a tabela `assuntos` e a coluna `nivel_arvore`, o `tipo_ativo` `assuntos` das importações, os códigos de auditoria `assuntos.importacao_*` já gravados, os IDs `ARVORE-NN`, a pasta da feature e a PRD. A tela do aluno "Raio-X do Edital" (`/raio-x`) é outra e não muda.
- **Reason**: Depois da C1 da req-017a, em 2026-12-24, o dono pediu: "Troque alguns termos da ferramenta no projeto todo: /assuntos = /raiox / assuntos = raio x / árvore de assuntos = raio x / arquivo CSV da árvore = CSV do Raio X / Importação da árvore falhou/iniciada/concluída = Importação do raio x falhou/iniciada/concluída". Sobre o alcance, escolheu "Tudo, inclusive código"; sobre a grafia, "\"Raio X\" sempre (Recommended)".
- **Trade-off**: O menu do Admin diz "Raio X" e o do aluno "Raio-X do Edital". A fila antiga `assuntos.importar` fica vazia no pg-boss da base `kofi`.
- **Status**: active

### AD-016
- **Decision**: As discursivas são o tipo `discursiva` da tabela `questoes`, inclusive as 447 oficiais da 2ª fase. Não têm gabarito nem alternativas; têm `padrao_resposta`, `disciplina`, `tipo_tarefa`, `idioma_resposta`, `limite_oficial`, `valor_pontos`, `nota_atualizacao_2026`, `rubrica_analitica_nc`, `avaliacao_linguistica_banca` e `cinco_versoes_ancora`. Entram pelo importador de questões da `018a`, no mesmo CSV. A tabela `discursivas_questoes` sai, e `discursivas_submissoes` aponta para `questoes`. Padrão de resposta, rubrica, avaliação e âncoras nunca saem do servidor (RN-038). Toda feature que escolhe questões objetivas (`006`, `008`, `020a`, `021`) filtra `tipo`; a `036a` e a `036b` leem as discursivas de `questoes`; a `019b` fica só com os flashcards.
- **Reason**: Durante a S1 da req-018a, em 2026-12-24, o dono pediu: "gostaria de incluir um novo tipo de questão. As discursivas, que são questões abertas." Depois escolheu "Novo tipo em questoes", "As 447 também", "Padrão de resposta (Recommended)", "Sim, colunas novas (Recommended)" e "Remover e apontar para questoes (Recommended)".
- **Trade-off**: A PRD (REQ-036, REQ-019, 3.1) fala em `discursivas_questoes`; quem ler a PRD precisa deste AD. `questoes` ganha colunas que só a discursiva usa, e as consultas de questões objetivas precisam lembrar do filtro por `tipo`.
- **Status**: active

### AD-017
- **Decision**: O aluno Free escolhe qualquer uma das 720 apostilas e vê no máximo 8. A cota não usa um conjunto fixo: `conteudos.amostra_free` não é marcado nem editado, e fica com o padrão `false`. A regra da cota e a contagem das 8 ficam para a `007b` e a `029`. A pergunta 14 do roteiro fica respondida para as apostilas.
- **Reason**: Na Specify da req-019a, em 2026-12-27, à pergunta sobre quais apostilas ficam com `amostra_free`, o dono respondeu: "O usuário free pode escolher qualquer apostila, porém ele só podem visuzaliar 8. "
- **Trade-off**: A PRD (1.2, 3.1) e a pergunta 14 do roteiro falam em 8 apostilas abertas marcadas com `amostra_free`; quem ler a PRD precisa deste AD. A `007b` precisa guardar quais 8 o aluno já abriu.
- **Status**: active

### AD-018
- **Decision**: Da req-019a em diante, nenhuma feature tem Verifier nem `verification.md`, e o `validate_verification.py` não roda. A feature fecha com o `check_proofs.py` verde no último commit de código: cada requisito com um teste que passou e a linha `**Build**:` passando. Os checks com walk (C1 e afins) seguem sendo do dono. A req-019a, já verificada (PASS), é a última com Verifier.
- **Reason**: Em 2026-12-27, depois do Verifier da req-019a, o dono pediu: "Quero remover a etapa do Verifier daqui pra frente". À pergunta sobre o que fecha uma feature sem ele, escolheu: "Só o check_proofs verde (Recommended)".
- **Trade-off**: Ninguém além de quem escreveu o código lê o diff contra a spec. Um comportamento errado que os testes não pegam passa adiante. Os scripts da tlc continuam avisando que falta o Verifier; o aviso é ignorado.
- **Status**: active

### AD-019
- **Decision**: Na Onda 1, cada concurso vende só 2 planos, o Passaporte Iniciante e o Passaporte Avançado, cada um com um preço cheio (a coluna `preco_vista_centavos`). O Pix custa o preço cheio menos um desconto percentual do concurso, de 0% a 50%, editado pelo Admin e igual para os 2 Passaportes dele. O cartão cobra o preço cheio, e os juros do parcelamento são do Asaas, definidos no pagamento e pagos pelo aluno. Não há tabela de acréscimo nem 12x fixo: a tabela `parcelamento_acrescimos` e as colunas `preco_12x_fixo_centavos`, `preco_cartao_fixo_centavos` e `parcelas_max` saem da base. Os 10 módulos avulsos ficam inativos até a próxima onda. O CACD começa com R$ 1.000,00 e R$ 1.260,00 de preço cheio e 0% de desconto no Pix.
- **Reason**: Na Specify da req-023a, em 2026-12-28, à pergunta sobre os percentuais de acréscimo de 2x a 11x, o dono respondeu: "O cliente sempre vai pagar os Juros que será puxado do banco Assas. O valor a vista no pix é que vai ter desconto." Sobre os avulsos: "Por enquanto não vamos pensar nos avulsos, vamos deixar isso para a proxima onda. De início vamos ter um plano para Iniciante e outro Avançado para cada concurso." Sobre o que o Admin edita: "Só o preço full de cada plano. A forma de pagamento é decidida pelo usuário e as taxas da financeira são definidas no momento do pagamento." Depois escolheu "Percentual único na tela (Recommended)", "Full = Pix atual", "Desativar na base" e, para o alcance do desconto, "Um por concurso". Sobre as colunas sem uso: "Limpa para não ficar lixo na base.", e depois "Remover colunas e tabela (Recommended)".
- **Trade-off**: A PRD (2.2, 2.3, REQ-023, RN-033, 3.1, L8) e o protótipo falam em "12x de R$ 89,90" e em avulsos; quem ler a PRD precisa deste AD. A `011a`, a `011c`, a `023b` (voucher sobre o preço à vista, RN-019) e a `030` (upgrade pelo preço à vista) precisam ler o preço cheio e o desconto do Pix desta regra. A pergunta 11 do roteiro fica respondida: não há percentuais de acréscimo.
- **Status**: active (AD-019)

### AD-020
- **Decision**: A `req-017b-arvore-edicao-admin` (CRUD do Raio X: arrastar e soltar, edição em massa, exportação) sai do M6 e entra no M2, logo depois da `023a` e antes da `011a`.
- **Reason**: Em 2026-12-28, ao saber que o Admin só importa o Raio X e as questões, o dono pediu: "Traga a 017b para logo depois da 023a". No mesmo dia, ampliou o escopo da `017b`: "Ação em massa para exclusão e edição de Conteúdos, Questões. - Seguir regras de exclusão e edição já definidas - Editar deve abrir modal permitindo editar somente a relação com o Raio X. - No editar, permitir mover questões e conteúdos para um assunto diferente: Selecionar frente, item e depois subtópico. - Antes de excluir, perguntar se tem certeza. - Incluir ação na auditoria. - No raio X, permitir somente exclusão em massa. Visualização do Raio X em cadeia." (as quebras de linha viraram espaço; o escopo está na seção 3 do roteiro)
- **Trade-off**: A venda (`011a`, `011b`) começa uma feature depois. A `017b` só depende da `017a`, já concluída, então nenhuma dependência quebra. A `017b` fica maior que o REQ-017: traz a exclusão e a troca de subtópico em massa de questões e conteúdos; a edição, a anulação e a retificação de uma questão (`018b`) continuam no M6.
- **Status**: active

### AD-021
- **Decision**: O aluno tem um concurso escolhido. No primeiro acesso à área do aluno, com um só concurso cadastrado, o sistema grava esse concurso sem perguntar; com mais de um, a página `/concurso` pede a escolha antes de qualquer outra página do aluno. Não há troca de concurso nesta onda. O modal de destravamento abre pelo botão "Upgrade" no lado direito do cabeçalho do aluno, que aparece só para quem não tem Passaporte ativo ou tem o Iniciante no concurso escolhido. O modal mostra os cartões "Passaportes Anuais (Pacotes Completos)" do protótipo, só com o Passaporte que o aluno ainda não tem, e o "Assinar" abre o passo de aceite do protótipo sem a linha "Nota fiscal eletrônica (NFS-e) automática". Até a `011b`, "Prosseguir para pagamento" fica desabilitado e nada é gravado.
- **Reason**: Na Specify da req-011a, em 2026-12-29, à pergunta sobre onde o modal abre, o dono respondeu: "Botão \"Upgrade\" no lado direito do header (aparece somente para quem é free ou tem o plano iniciante)". Sobre o concurso: "Na área do aluno, ele deve escolher um concurso no primeiro acesso à plataforma. A partir daí ele sempre vai logar no concurso selecionado. Depois vamos incluir a opção dele adicionar outro concurso, e quando tiver essa opção, ele vai ter que trocar o concurso toda vez que ele acessar a plataforma. Se tiver só um concurso cadastrado, considerar este o concurso selecionado pelo aluno no primeiro acesso." Depois escolheu "Abre o modal de aceite", "Segue desabilitado (Recommended)", "Só o que falta (Recommended)", "Preço cheio, com aviso (Recommended)" (para o aluno com Iniciante, até a `030`), "Literal, sem a NFS-e (Recommended)", "Dentro da 011a (Recommended)" e "Página /concurso simples (Recommended)".
- **Trade-off**: O protótipo põe os cartões na Tela Inicial e não tem botão "Upgrade"; a PRD (REQ-011) fala em módulo avulso e upgrade proporcional dentro do modal, que ficam para a próxima onda (AD-019) e para a `030`. A NFS-e só volta à tela quando a `011d` responder a pergunta 13 do roteiro. A feature que permitir mais de um concurso por aluno muda a regra de `/concurso`.
- **Status**: active (AD-021)
