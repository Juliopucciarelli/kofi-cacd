# req-001-login-google-lgpd Specification

**Approved**: 2026-12-23 - user: "2. Sim" (à pergunta "Você aprova a spec da req-001 para eu seguir para o Design?")

## Problem Statement

O aluno ainda não consegue entrar na plataforma. A fundação (req-000a) ligou o provedor Google do Better Auth e a casca do aluno (req-000b) já protege `/inicio`, mas não há botão de entrada, o cadastro não grava o aceite dos Termos, a sessão usa o prazo padrão do Better Auth e não existe o limite de 2 sessões da NFR-017. Os textos jurídicos v1.1 estão só em `.docx`, e o aviso legal do login precisa de páginas para onde apontar. Todas as features do aluno dependem desta.

## Goals

- [ ] Um visitante entra com o Google em `/` e cai em `/inicio` com conta Free criada, com o aceite dos Termos v1.1 gravado.
- [ ] A sessão do aluno vale 30 dias fixos e nunca existem mais de 2 sessões válidas por aluno; o aparelho derrubado vê o aviso da PRD.
- [ ] Termos de Uso, Política de Privacidade e Política de Reembolso ficam públicos em `/termos`, `/privacidade` e `/reembolso`, com o texto v1.1 idêntico ao `.docx`.
- [ ] Login de aluno nunca abre o Admin, e tokens do Google nunca vazam.

## Out of Scope

| Feature | Reason |
| --- | --- |
| Landing do protótipo e FAQ estático | Adiados (AD-013): "Pular o site por enquanto, vamos focar no sistema." |
| Modal de Boas-Vindas com vídeo | REQ-002, feature `req-002-boas-vindas`; esta feature leva o aluno a `/inicio` sem o modal. |
| Novo aceite quando os Termos mudarem de versão | O dono escolheu "Nada na Onda 1"; só o cadastro grava o aceite. |
| Aceite no checkout | A PRD (L1) põe aceite também no checkout; entra com a `011b`. |
| Preencher razão social, CNPJ e data de lançamento nos textos jurídicos | Dados externos pendentes (roteiro §6); os textos vão como estão no `.docx`. |
| Desativar aluno pelo Admin e listar sessões do aluno | `req-022a-alunos-e-cortesias`; aqui só o efeito de `ativo = false` no login. |
| Cadastro por e-mail e senha para aluno | A PRD define login do aluno só com Google (REQ-001, ADR-05). |
| Login de admin | `req-015-auth-admin`, concluída; o limite de 2 sessões não vale para admin. |

---

## Must never

| # | Must never | Criterion |
| --- | --- | --- |
| N1 | Login Google dar acesso ao Admin ou entrar numa conta de admin com o mesmo e-mail | AUTH-07, AUTH-18 |
| N2 | Um aluno ter mais de 2 sessões válidas ao mesmo tempo, inclusive com logins simultâneos | AUTH-14, AUTH-15 |
| N3 | Conta de aluno criada sem `termos_versao_aceita` e `termos_aceito_em` | AUTH-03, AUTH-22 |
| N4 | Token do Google (access, refresh ou id) em log, Sentry ou resposta de API | AUTH-21 |

## External behavior

| Behavior relied on | Verified by | Evidence |
| --- | --- | --- |
| No ID token do Google, `sub` é "unique among all Google Accounts and never reused" e "is never changed"; o Google manda usar `sub`, não `email`, como identificador, porque o e-mail "could change over time" | doc | https://developers.google.com/identity/openid-connect/openid-connect, seção "An ID token's payload", lida em 2026-12-23 |
| Com o escopo `email`, o ID token traz `email` e `email_verified` ("True if the user's email address has been verified; otherwise false"); com `profile`, `name` e `picture` "might be provided" e nunca são garantidos | doc | mesma página, seções "An ID token's payload" e "Authentication URI parameters", lida em 2026-12-23 |
| Better Auth 1.7.31: o provedor Google pede os escopos `email profile openid` por padrão, identifica a conta por `profile.sub` e mapeia `name`, `email`, `picture` → `image` e `email_verified` → `emailVerified` | doc | `@better-auth/core/dist/social-providers/google.mjs` linhas 57-68 e 118-136, lido em 2026-12-23 |
| Better Auth 1.7.31: no callback OAuth, procura primeiro a conta pelo par provedor + `accountId`; com `overrideUserInfoOnSignIn: true` no provedor, atualiza nome, imagem e e-mail do usuário a cada login; com o vínculo desligado, e-mail já existente sem a conta Google devolve o erro `account not linked` | doc | `better-auth/dist/oauth2/link-account.mjs` linhas 127-178 e 279-295; `@better-auth/core/dist/oauth2/oauth-provider.d.mts` linha 381, lidos em 2026-12-23; BASE-26 prova a recusa |
| Better Auth 1.7.31: `POST /sign-in/social` aceita `errorCallbackURL` para onde redireciona em erro; `session.expiresIn` define o prazo e `session.disableSessionRefresh` impede que o uso renove o prazo | doc | `better-auth/dist/api/routes/sign-in.mjs` linha 38; `@better-auth/core/dist/types/init-options.d.mts` linhas 953-967; `better-auth/dist/api/routes/session.mjs` linha 183, lidos em 2026-12-23 |

## Assumptions & Open Questions

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Versão gravada em `termos_versao_aceita` | `"1.1"`, a versão escrita nos três `.docx` | Os textos dizem "Versão 1.1"; a coluna é `varchar(32)` | y - `.docx` v1.1 (PRD L1) |
| Plano Free no cadastro | Nenhuma licença criada; Free é a ausência de licença | Assim a `req-029` decide o acesso (`podeAcessar`) | y - req-029 |
| Google sem `name` no ID token | O nome da conta é a parte do e-mail antes do `@` | `usuarios.nome` é obrigatório e o Google não garante `name` | y - dono: "1. Sim" |

**Open questions:** none - all resolved or logged above.

## Answers

- Landing e FAQ (Specify da req-028a): "Pular requisito de FAQ por agora.", "Pular FAQ por agora", "Pular o site por enquanto, vamos focar no sistema." - Out of Scope (landing e FAQ); AD-013
- Tour da landing: "Esconder até a REQ-002 (Recommended)" - AD-013 (vale quando a landing voltar); nenhum critério nesta feature
- Páginas jurídicas: "Entram na req-001 (Recommended)" - criteria AUTH-19, AUTH-20; AD-013
- Entrada: "Na página / (Recommended)" - criteria AUTH-01, AUTH-10
- Sessão: "Fixo: 30 dias desde o login (Recommended)" - criteria AUTH-12, AUTH-13
- Campos jurídicos em branco: "Copiar como está (Recommended)" - criterion AUTH-19
- OAuth: "Esperar as credenciais" - criteria AUTH-02, AUTH-03 (o fechamento da feature exige um login com o Google de verdade, além dos testes com o Google simulado)
- Nova versão dos Termos: "Nada na Onda 1 (Recommended)" - criterion AUTH-05; Out of Scope (novo aceite)
- E-mail não verificado: "Recusar o login (Recommended)" - criterion AUTH-06
- Must never: "Aluno abrir o Admin, 3 sessões ao mesmo tempo, Conta sem aceite, Token do Google vazar" - criteria AUTH-07, AUTH-18, AUTH-14, AUTH-15, AUTH-03, AUTH-22, AUTH-21 (Must never N1 a N4)
- Textos: "Aceito todos (Recommended)" - criteria AUTH-01, AUTH-06, AUTH-07, AUTH-08, AUTH-09
- Google sem `name` (usar a parte do e-mail antes do `@`): "1. Sim" - criterion AUTH-11

## User Stories

### P1: Entrar com o Google ⭐ MVP

**User Story**: Como visitante, quero entrar com minha conta Google, para usar a plataforma de graça sem criar senha.

**Why P1**: Nenhuma tela do aluno é usável sem login.

**Acceptance Criteria**:

1. **AUTH-01** WHEN alguém sem sessão abre `/` THEN o sistema SHALL mostrar o título "Entre na sua conta", o texto "Sem cobrança no cadastro: explore gratuitamente a plataforma por dentro e só assine quando quiser destravar os módulos completos.", o botão "Entrar Grátis com Google", logo abaixo dele o aviso "Ao continuar, você concorda com nossos Termos de Uso e Política de Privacidade" com "Termos de Uso" ligado a `/termos` e "Política de Privacidade" ligado a `/privacidade`, e um rodapé com os links "Termos de Uso", "Política de Privacidade" e "Política de Reembolso".
2. **AUTH-02** WHEN o visitante clica em "Entrar Grátis com Google" THEN o sistema SHALL levá-lo à autorização do Google com os escopos `openid email profile` e retorno em `/api/auth/callback/google`.
3. **AUTH-03** WHEN o Google devolve um `sub` sem conta no Kofi, com `email_verified` verdadeiro e um e-mail que não está em `usuarios` THEN o sistema SHALL criar, numa única transação, o usuário com `papel = aluno`, o nome, o e-mail em minúsculas, `email_verificado = true`, a foto em `imagem_url`, `termos_versao_aceita = "1.1"` e `termos_aceito_em` = agora, a conta Google com `account_id` = `sub`, sem nenhuma licença, e abrir `/inicio` com a sessão criada.
4. **AUTH-04** WHEN uma conta de aluno é criada THEN o sistema SHALL registrar o evento `conta_criada` em `eventos_produto` com `origem = google`.
5. **AUTH-05** WHEN o Google devolve um `sub` que já tem conta de aluno THEN o sistema SHALL entrar nessa conta, atualizar nome, e-mail e foto com os valores do Google, sem mudar `termos_versao_aceita` nem `termos_aceito_em` e sem criar outro usuário.
6. **AUTH-06** IF o Google devolve `email_verified` falso THEN o sistema SHALL não criar usuário, conta nem sessão e voltar para `/` com o aviso "Seu e-mail ainda não foi verificado no Google. Verifique-o e tente de novo."
7. **AUTH-07** IF o e-mail devolvido pelo Google já pertence a um usuário que não tem essa conta Google (um admin, por exemplo) THEN o sistema SHALL não criar sessão nem vínculo e voltar para `/` com o aviso "Não foi possível entrar com esta conta Google. Tente novamente ou use outra conta."
8. **AUTH-08** IF o `sub` pertence a um aluno com `ativo = false` THEN o sistema SHALL não criar sessão e voltar para `/` com o aviso "Sua conta está desativada. Fale com koficacd@gmail.com."
9. **AUTH-09** IF o visitante cancela no Google ou o Google devolve qualquer outro erro THEN o sistema SHALL voltar para `/` com o aviso de AUTH-07, sem criar usuário nem sessão.
10. **AUTH-10** WHEN um aluno com sessão válida abre `/` THEN o sistema SHALL redirecionar para `/inicio`.
11. **AUTH-11** IF o ID token não traz `name` THEN o sistema SHALL criar a conta com o nome igual à parte do e-mail antes do `@`.

**Independent Test**: com o Google simulado, clicar no botão em `/`, voltar do callback com um `sub` novo e cair em `/inicio`; conferir no banco `termos_versao_aceita = "1.1"`; repetir com `email_verified` falso e ver o aviso em `/`.

---

### P1: Sessão de 30 dias e limite de 2 aparelhos

**User Story**: Como dono da plataforma, quero que cada aluno tenha no máximo 2 sessões, para dificultar o rateio de contas (NFR-017).

**Why P1**: Regra da PRD contra o compartilhamento de conta, ligada à proteção do acervo.

**Acceptance Criteria**:

1. **AUTH-12** WHEN um aluno entra THEN o sistema SHALL criar a sessão com validade de 30 dias a partir do login, e o uso da plataforma SHALL não estender esse prazo.
2. **AUTH-13** IF a sessão do aluno passou dos 30 dias THEN a próxima requisição SHALL receber 401 em `/api` e redirecionar para `/` nas páginas.
3. **AUTH-14** WHEN um aluno com 2 sessões válidas entra num 3º aparelho THEN o sistema SHALL encerrar a sessão mais antiga, e a próxima página aberta no aparelho dela SHALL voltar para `/` com o aviso "Sua conta foi acessada em outro dispositivo" (em `/api`, 401).
4. **AUTH-15** WHILE vários logins do mesmo aluno chegam ao mesmo tempo, the system SHALL terminar com no máximo 2 sessões válidas, as mais recentes.
5. **AUTH-16** The limite de 2 sessões SHALL valer só para alunos; sessões de admin não contam nem são encerradas por ele.
6. **AUTH-17** WHEN o aluno usa "Sair" no menu da conta THEN o sistema SHALL apagar só aquela sessão e abrir `/`.

**Independent Test**: entrar três vezes com o mesmo `sub` simulado, com cookies separados; a 1ª sessão recebe 401 e a página dela volta para `/` com o aviso; disparar 5 logins em paralelo e contar 2 sessões válidas; avançar o relógio 30 dias e ver a sessão recusada.

---

### P1: Aluno nunca abre o Admin

**Acceptance Criteria**:

1. **AUTH-18** WHEN um aluno criado pelo login Google abre `/admin` ou chama `/api/v1/admin/*` THEN o sistema SHALL redirecionar para `/inicio` nas páginas e responder 403 na API.

---

### P1: Páginas jurídicas públicas

**User Story**: Como visitante, quero ler os Termos, a Privacidade e o Reembolso antes de entrar, para saber com o que estou concordando.

**Why P1**: O aviso legal do login aponta para essas páginas, e o aceite gravado se refere a esse texto.

**Acceptance Criteria**:

1. **AUTH-19** WHEN alguém, com ou sem sessão, abre `/termos`, `/privacidade` ou `/reembolso` THEN o sistema SHALL mostrar o texto de `01_Termos_de_Uso_Kofi.docx`, `02_Politica_de_Privacidade_LGPD_Kofi.docx` ou `03_Politica_de_Reembolso_Kofi.docx` (v1.1), palavra por palavra, com os títulos e a ordem das seções do `.docx`, a tabela de dados da Política de Privacidade como tabela e os campos em branco ("[DATA DO LANÇAMENTO COMERCIAL]" e "[Kofi Concursos — razão social e CNPJ em formalização, a preencher antes da abertura de vendas pagas]") como estão.
2. **AUTH-20** The três páginas jurídicas SHALL ter um link para `/` e o mesmo rodapé de AUTH-01.

---

### P1: Funciona no celular

**Acceptance Criteria**:

1. **AUTH-23** WHILE a largura da tela é de 360px, the páginas `/`, `/termos`, `/privacidade` e `/reembolso` SHALL não ter rolagem horizontal, e o botão e os links SHALL ter alvo de toque de pelo menos 44×44px (AD-006).

---

### P1: Nada vaza e nada fica pela metade

**Acceptance Criteria**:

1. **AUTH-21** The system SHALL não gravar access token, refresh token nem ID token do Google em log, Sentry ou resposta de API.
2. **AUTH-22** IF qualquer gravação do cadastro (usuário, aceite ou conta Google) falha THEN o sistema SHALL não deixar usuário, conta nem sessão gravados.

---

## Differences from the source

| Source shows | Product shows | Confirmed |
| --- | --- | --- |
| Protótipo: modal de acesso da landing com abas "Já tenho conta"/"Criar conta", botão "Continuar com Google" e cadastro por e-mail e senha | Página `/` com o botão "Entrar Grátis com Google" da PRD e sem e-mail e senha (AUTH-01); a landing e o modal ficaram para depois | y - AD-013 e PRD REQ-001 (aluno entra só com Google) |
| Roteiro: Termos, Privacidade e Reembolso na `req-028a` | As três páginas nesta feature (AUTH-19) | y - AD-013 |

## Sources

- `docs/engenharia/PRD_Kofi_CACD_v2.1.md` - REQ-001 (botão, aviso legal, escopos, `sub`, sessão de 30 dias, 2 sessões e o aviso literal); NFR-006 (rate-limit em auth); NFR-008 (login Google mínimo); NFR-017 (anti-rateio); ADR-05; tabela `usuarios` (`termos_versao_aceita`, `termos_aceito_em`); L1 (textos jurídicos v1.1).
- `docs/engenharia/Documentos_Juridicos_Kofi/` - os três `.docx` v1.1.
- `docs/engenharia/roteiro-onda-1.md` - linha da `req-001-login-google-lgpd` e §6 (projeto no Google Cloud).
- `.specs/STATE.md` - AD-002 (contas separadas por papel), AD-004 (rate-limit no Postgres), AD-006 (desktop-first, 360px), AD-009 (temas), AD-013 (landing adiada, jurídico nesta feature).
- `.specs/features/req-000a-fundacao/spec.md` - BASE-24 a BASE-30 (Better Auth, provedor Google, vínculo desligado, rate-limit do login).
- `.specs/features/req-000b-casca-e-design-system/spec.md` - casca do aluno, menu da conta e `AvisoDoMotivo` em `/`.
- O protótipo `04_Prototipo_Interativo_Kofi_CACD_ABRA_AQUI.html` desenha o acesso só dentro da landing adiada; a página `/` e as páginas jurídicas recebem critérios de resultado, e o layout segue o design system.
