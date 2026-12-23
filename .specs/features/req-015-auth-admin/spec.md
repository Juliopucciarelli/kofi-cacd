# req-015-auth-admin Specification

**Approved**: 2026-12-23 - user: "Aprovo, pode seguir para o Design"

## Problem Statement

O Admin (`/admin`) já tem casca e rotas protegidas (`rotaAdmin`, req-000a e req-000b), mas ninguém consegue entrar: não há tela de login, não há como criar o primeiro admin nem convidar outros, e as regras da PRD para contas de admin (bloqueio, expiração por inatividade, último admin ativo, auditoria) não existem. Todas as telas do Admin das próximas features dependem disso, e o convite é o primeiro e-mail que a plataforma envia.

## Goals

- [ ] Um admin entra em `/admin/entrar` com e-mail e senha, com o bloqueio de 15 min após 5 falhas e a expiração de 8 h sem uso da PRD.
- [ ] O primeiro admin nasce de variáveis de ambiente; os demais, por convite de 48 h.
- [ ] Um admin gerencia os outros (listar, convidar, desativar, reativar) sem nunca deixar a plataforma sem admin ativo, e cada ação fica na `auditoria`, visível numa tela.
- [ ] Existe um único cliente de e-mail (Resend), usado pelo convite e pela redefinição de senha.

## Out of Scope

| Feature | Reason |
| --- | --- |
| Níveis de permissão entre admins | Um único nível na Onda 1 (recomendação da pergunta 23 do roteiro); a PRD não define níveis. |
| Reenviar ou cancelar convite pela tela | O dono não escolheu na Q6; um novo convite para o mesmo e-mail cobre o caso (ADMAUTH-21). |
| Auditar login, falha, bloqueio e saída | O dono escolheu "Só gestão" (Q7); esses eventos ficam no log da aplicação (pino). |
| Envio real por Resend, SPF, DKIM e DMARC em `koficacd.com.br` | Conta e DNS ainda não existem (Q7); o dono testa o envio manualmente quando configurar as variáveis (Q11). A feature fecha com o cliente testado contra um falso, e a `req-000c` confere a entrega (NFR-018). |
| Troca de senha pelo admin logado (sem e-mail) | Não pedido; a redefinição por link cobre a senha esquecida. |
| Prazo e limite de sessões do aluno | Pertencem à `req-001-login-google-lgpd`; a sessão do aluno não muda nesta feature. |
| Filtros e busca na tela da auditoria | Não pedido; a tela lista do mais novo ao mais antigo, paginada. |
| Admin e aluno na mesma conta | AD-002: contas separadas por papel. |

---

## Must never

| # | Must never | Criterion |
| --- | --- | --- |
| N1 | Admin bloqueado nos 15 min, desativado ou com sessão vencida (8 h) conseguir usar o Admin | ADMAUTH-05, ADMAUTH-08, ADMAUTH-10, ADMAUTH-31 |
| N2 | Link de convite ou de redefinição de senha usado duas vezes, depois do prazo, ou guardado em texto puro no banco | ADMAUTH-18, ADMAUTH-19, ADMAUTH-20, ADMAUTH-27, ADMAUTH-28 |
| N3 | Ficar sem admin ativo, inclusive por duas desativações ao mesmo tempo | ADMAUTH-33, ADMAUTH-34 |
| N4 | Senha, hash, token de convite ou de redefinição em log, auditoria, resposta de API ou e-mail (fora o próprio link) | ADMAUTH-46, ADMAUTH-47 |
| N5 | Login de aluno (ou de alguém sem conta de admin) abrir o Admin | ADMAUTH-03, ADMAUTH-16 |

## External behavior

| Behavior relied on | Verified by | Evidence |
| --- | --- | --- |
| Resend envia por `POST https://api.resend.com/emails` com `from`, `to`, `subject` e `html`/`text`; sucesso devolve `{ "id": ... }`; o SDK `resend` devolve `{ data, error }` sem lançar, e só lança em falha de rede | doc | https://resend.com/docs/api-reference/emails/send-email e https://resend.com/docs/send-with-nodejs, lidas em 2026-12-23 |
| O cabeçalho `Idempotency-Key` (até 256 caracteres, vale 24 h) evita e-mail duplicado; a mesma chave com outro corpo dá 409 `invalid_idempotent_request` | doc | https://resend.com/docs/api-reference/emails/send-email e https://resend.com/docs/api-reference/errors, lidas em 2026-12-23 |
| Limite padrão de 10 requisições por segundo por time; acima disso, 429 `rate_limit_exceeded` com `retry-after` | doc | https://resend.com/docs/api-reference/rate-limit, lida em 2026-12-23 |
| Sem domínio verificado, o Resend só entrega para o e-mail do dono da conta (403 `validation_error`) | doc | https://resend.com/docs/api-reference/errors e https://resend.com/docs/dashboard/domains/introduction, lidas em 2026-12-23 |
| Better Auth 1.7.31: `POST /request-password-reset` responde igual exista ou não o e-mail e só chama `sendResetPassword` para usuário existente; o token vale `resetPasswordTokenExpiresIn` (padrão 3600 s); `revokeSessionsOnPasswordReset: true` apaga as sessões na troca | doc | `node_modules/.../better-auth/dist/api/routes/password.mjs` linhas 58-96 e `dist/utils/password.mjs` linha 34, lidos em 2026-12-23; https://www.better-auth.com/docs/authentication/email-password |
| Better Auth guarda o identificador de verificação com hash quando `verification.storeIdentifier` é `'hashed'` | doc | `dist/db/internal-adapter.mjs` linha 782 e `@better-auth/core/dist/types/init-options.d.mts` linha 1230, lidos em 2026-12-23; os testes de ADMAUTH-28 provam |
| Better Auth: `session.expiresIn` com `session.updateAge` renova o prazo da sessão a cada uso depois de `updateAge`; `hooks.before` com `APIError` aborta `/sign-in/email` | doc | https://www.better-auth.com/docs/concepts/session-management e https://www.better-auth.com/docs/concepts/hooks, lidas em 2026-12-23; os testes de ADMAUTH-04 a ADMAUTH-10 provam |

## Assumptions & Open Questions

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Hash do token de convite | SHA-256 do token aleatório de 32 bytes, em `convites_admin.token_hash` (`char(64)`, já no schema) | A coluna já existe com esse formato (req-000a, BASE-13) | y - schema da req-000a |
| Retentativas do envio | Até 3 tentativas na própria requisição, com a mesma `Idempotency-Key`; sem fila no worker | NFR-018 pede até 3 retentativas; uma fila guardaria o link com o token em texto puro no banco, o que N2 proíbe | y - NFR-018 e Must never N2 (Q8) |

**Open questions:** none - all resolved or logged above.

## Answers

- Q1 Serviço de e-mail: "Resend (Recomendado)" - criteria ADMAUTH-40, ADMAUTH-41, ADMAUTH-42
- Q2 Recuperação de senha: "Link por e-mail (Recomendado)" - criteria ADMAUTH-24, ADMAUTH-25, ADMAUTH-26, ADMAUTH-27, ADMAUTH-28, ADMAUTH-29
- Q3 Primeiro admin: "Variável de ambiente" - criteria ADMAUTH-35, ADMAUTH-36, ADMAUTH-37, ADMAUTH-38, ADMAUTH-39
- Q4 Mensagem no bloqueio: "Aviso explícito (Recomendado)" - criteria ADMAUTH-04, ADMAUTH-05
- Q5 Escopo da tela Administradores: "Reativar admin, Último acesso na lista, Tela da auditoria" - criteria ADMAUTH-30, ADMAUTH-32, ADMAUTH-43, ADMAUTH-44, ADMAUTH-45; Out of Scope (reenviar e cancelar convite)
- Q6 Eventos da auditoria: "Só gestão" - criterion ADMAUTH-47; Out of Scope (login, falha, bloqueio e saída)
- Q7 Conta Resend e DNS: "Ainda não (Recomendado)" - criterion ADMAUTH-42; Out of Scope (envio real, SPF, DKIM e DMARC)
- Q8 Must never: "Entrar bloqueado/desativado, Convite ou link reaproveitado, Ficar sem admin ativo, Vazar senha ou token" - criteria ADMAUTH-05, ADMAUTH-08, ADMAUTH-10, ADMAUTH-31, ADMAUTH-19, ADMAUTH-27, ADMAUTH-28, ADMAUTH-33, ADMAUTH-34, ADMAUTH-46 (Must never N1 a N4)
- Q9 Novo convite para e-mail com convite pendente: "Novo substitui (Recomendado)" - criteria ADMAUTH-19, ADMAUTH-21
- Q10 Mensagem do admin desativado: "Explícita" - criterion ADMAUTH-08
- Q11 E-mail sem conta Resend: "Não testar envios de e-mail por enquanto. Eu vou testar manualmente quando tiver a conta do Resend e configuar os dados nas variaveis de ambiente" - criteria ADMAUTH-42, ADMAUTH-54; Out of Scope (envio real)
- Q12 Demais padrões (textos, rotas, item "Auditoria" no menu, ordem da lista, 50 por página, nome "Administrador"): "Aceito todos (Recomendado)" - criteria ADMAUTH-01, ADMAUTH-03, ADMAUTH-13, ADMAUTH-15, ADMAUTH-17, ADMAUTH-19, ADMAUTH-22, ADMAUTH-24, ADMAUTH-27, ADMAUTH-28, ADMAUTH-30, ADMAUTH-33, ADMAUTH-35, ADMAUTH-43, ADMAUTH-45, ADMAUTH-49

## User Stories

### P1: Entrar no Admin ⭐ MVP

**User Story**: Como admin, quero entrar em `/admin` com e-mail e senha, para usar o painel.

**Why P1**: Nenhuma tela do Admin é usável sem login.

**Acceptance Criteria**:

1. **ADMAUTH-01** WHEN alguém sem sessão abre `/admin` ou qualquer página abaixo dele (exceto `/admin/entrar`, `/admin/convite/<token>` e `/admin/redefinir-senha`) THEN o sistema SHALL redirecionar para `/admin/entrar`.
2. **ADMAUTH-02** WHEN um admin ativo e sem bloqueio envia e-mail e senha corretos em `/admin/entrar` THEN o sistema SHALL criar a sessão e abrir `/admin`.
3. **ADMAUTH-03** IF o e-mail não existe, a senha está errada ou o e-mail é de um aluno THEN o sistema SHALL mostrar "E-mail ou senha incorretos.", sem criar sessão e sem dizer qual dos dois errou.
4. **ADMAUTH-04** WHEN um admin erra a senha pela 5ª vez seguida THEN o sistema SHALL gravar `bloqueado_ate` = agora + 15 min e mostrar "Acesso bloqueado após 5 tentativas erradas. Tente de novo em 15 minutos."
5. **ADMAUTH-05** WHILE `bloqueado_ate` está no futuro, the system SHALL recusar o login daquele admin com a mensagem de ADMAUTH-04, mesmo com a senha correta, sem criar sessão e sem somar tentativa.
6. **ADMAUTH-06** WHEN um admin entra com sucesso THEN o sistema SHALL zerar `tentativas_falhas` e gravar a data do login como seu último acesso.
7. **ADMAUTH-07** WHEN um admin erra a senha depois que o bloqueio terminou THEN o sistema SHALL contar essa tentativa como a 1ª de uma nova série.
8. **ADMAUTH-08** IF um admin com `ativo = false` envia e-mail e senha corretos THEN o sistema SHALL mostrar "Sua conta de administrador está desativada. Fale com outro administrador." sem criar sessão (com a senha errada, vale ADMAUTH-03).
9. **ADMAUTH-09** WHILE um admin faz requisições com intervalo menor que 8 h, the system SHALL manter a sessão válida.
10. **ADMAUTH-10** IF a sessão de um admin fica 8 h sem nenhuma requisição THEN a próxima requisição SHALL receber 401 em `/api` e redirecionar para `/admin/entrar` nas páginas.
11. **ADMAUTH-11** WHEN um admin usa "Sair" no menu da conta THEN o sistema SHALL apagar a sessão e abrir `/admin/entrar`.
12. **ADMAUTH-12** WHEN um admin com sessão válida abre `/admin/entrar` THEN o sistema SHALL redirecionar para `/admin`.
13. **ADMAUTH-13** IF o e-mail ou a senha estão vazios no envio THEN a tela SHALL marcar o campo vazio com "Preencha este campo." sem chamar o servidor.
14. **ADMAUTH-14** WHILE o login está sendo enviado, the tela SHALL desabilitar o botão "Entrar" e mostrar que está carregando.
15. **ADMAUTH-15** The tela `/admin/entrar` SHALL ter o link "Esqueci a senha", que abre `/admin/redefinir-senha`.
16. **ADMAUTH-16** WHEN um aluno logado abre `/admin/entrar` THEN o sistema SHALL redirecionar para `/inicio` (CASCA-20 continua valendo para o resto do Admin).

**Independent Test**: com um admin criado pelo factory, entrar em `/admin/entrar`, ver `/admin`; errar 5 vezes e ver o aviso de bloqueio; avançar o relógio 8 h e ver a sessão recusada.

---

### P1: Convidar um admin

**User Story**: Como admin, quero convidar outra pessoa por e-mail, para ela criar a própria conta de admin.

**Why P1**: É o único jeito de ter mais de um admin, e o primeiro e-mail da plataforma.

**Acceptance Criteria**:

1. **ADMAUTH-17** WHEN um admin informa um e-mail válido em "Convidar administrador" THEN o sistema SHALL gravar um convite com o hash do token e `expira_em` = agora + 48 h, enviar ao e-mail o link `/admin/convite/<token>` e mostrar "Convite enviado para <e-mail>."
2. **ADMAUTH-18** WHEN a pessoa abre um link de convite válido THEN o sistema SHALL mostrar o e-mail convidado e um formulário com nome, senha e confirmação da senha.
3. **ADMAUTH-19** IF o link de convite está expirado, já foi aceito, foi substituído por outro convite ou não existe THEN o sistema SHALL mostrar "Este convite não vale mais. Peça um novo convite a um administrador." sem formulário.
4. **ADMAUTH-20** WHEN a pessoa envia nome e senha válidos por um convite válido THEN o sistema SHALL criar o usuário com papel `admin`, guardar a senha com Argon2id, marcar `aceito_em`, iniciar a sessão e abrir `/admin`.
5. **ADMAUTH-21** WHEN um admin convida um e-mail que já tem convite pendente THEN o sistema SHALL criar o novo convite e invalidar o anterior.
6. **ADMAUTH-22** IF o e-mail convidado já pertence a qualquer usuário (aluno ou admin) THEN o sistema SHALL recusar com "Este e-mail já tem uma conta no Kofi." sem criar convite nem enviar e-mail.
7. **ADMAUTH-23** IF a senha tem menos de 12 ou mais de 128 caracteres, a confirmação não confere ou o nome está vazio THEN o sistema SHALL recusar o envio marcando o campo, sem criar usuário nem consumir o convite.
8. **ADMAUTH-48** IF duas requisições aceitam o mesmo convite ao mesmo tempo THEN o sistema SHALL criar uma única conta e responder à outra com a mensagem de ADMAUTH-19.
9. **ADMAUTH-49** IF o envio do e-mail de convite falha nas 3 tentativas THEN o sistema SHALL apagar o convite e mostrar "Não foi possível enviar o convite. Tente de novo em instantes."
10. **ADMAUTH-50** IF o e-mail informado não tem formato de e-mail ou passa de 254 caracteres THEN o sistema SHALL recusar com o campo marcado, sem criar convite.

**Independent Test**: convidar um e-mail com o cliente de e-mail falso, abrir o link capturado, criar a conta e cair em `/admin` logado; abrir o mesmo link de novo e ver a mensagem de convite inválido.

---

### P1: Redefinir a senha esquecida

**User Story**: Como admin, quero redefinir minha senha por um link no e-mail, para voltar a entrar sem depender de outro admin.

**Why P1**: Sem isso, um único admin que esquece a senha perde o acesso ao painel.

**Acceptance Criteria**:

1. **ADMAUTH-24** WHEN alguém informa um e-mail em `/admin/redefinir-senha` THEN o sistema SHALL mostrar "Se este e-mail for de um administrador, enviamos um link para redefinir a senha." qualquer que seja o e-mail.
2. **ADMAUTH-25** WHEN o e-mail informado é de um admin ativo THEN o sistema SHALL enviar a ele um link de redefinição que vale 1 h.
3. **ADMAUTH-26** IF o e-mail informado não existe, é de um aluno ou de um admin desativado THEN o sistema SHALL não enviar e-mail.
4. **ADMAUTH-27** WHEN o admin envia uma senha nova válida (12 a 128 caracteres, confirmação igual) por um link válido THEN o sistema SHALL trocar a senha, apagar todas as sessões dele, zerar `tentativas_falhas` e `bloqueado_ate`, invalidar o link e abrir `/admin/entrar` com "Senha redefinida. Entre com a nova senha."
5. **ADMAUTH-28** IF o link de redefinição está expirado, já foi usado ou não existe THEN o sistema SHALL mostrar "Este link não vale mais. Peça um novo na tela de login." sem formulário.
6. **ADMAUTH-29** IF a 11ª solicitação de redefinição do mesmo IP chega dentro de 1 minuto THEN o sistema SHALL responder 429 com a mensagem de BASE-30.

**Independent Test**: pedir a redefinição de um admin com o cliente falso, usar o link, entrar com a nova senha; ver que a sessão antiga recebe 401 e que o link usado não vale mais.

---

### P1: Gerenciar administradores

**User Story**: Como admin, quero ver os administradores e desativar ou reativar contas, para controlar quem entra no painel.

**Why P1**: A PRD exige a gestão e a regra do último admin ativo.

**Acceptance Criteria**:

1. **ADMAUTH-30** WHEN um admin abre "Administradores" (`/admin/admins`) THEN o sistema SHALL listar cada admin com nome, e-mail, situação ("Ativo" ou "Desativado") e último acesso (data e hora em Brasília, ou "Nunca"), e cada convite pendente com o e-mail, a situação "Convite pendente" e a data em que expira; admins ativos primeiro, depois desativados, por nome, e os convites ao final.
2. **ADMAUTH-31** WHEN um admin confirma "Desativar" em outro admin ativo THEN o sistema SHALL gravar `ativo = false`, apagar todas as sessões dele e mostrar a situação "Desativado".
3. **ADMAUTH-32** WHEN um admin confirma "Reativar" num admin desativado THEN o sistema SHALL gravar `ativo = true`, zerar `tentativas_falhas` e `bloqueado_ate` e mostrar a situação "Ativo".
4. **ADMAUTH-33** IF a desativação deixaria nenhum admin ativo THEN o sistema SHALL recusar com "Não é possível desativar o último administrador ativo." sem alterar nada.
5. **ADMAUTH-34** IF duas desativações chegam ao mesmo tempo e juntas deixariam nenhum admin ativo THEN o sistema SHALL aplicar uma e recusar a outra com a mensagem de ADMAUTH-33.
6. **ADMAUTH-51** WHEN um admin desativa a própria conta (havendo outro admin ativo) THEN o sistema SHALL apagar a sessão dele e abrir `/admin/entrar`.
7. **ADMAUTH-52** WHEN um admin usa "Desativar" ou "Reativar" THEN a tela SHALL pedir confirmação com o nome do admin antes de enviar.
8. **ADMAUTH-53** IF a lista de administradores falha ao carregar THEN a tela SHALL mostrar o estado de erro com "Tentar de novo".

**Independent Test**: com dois admins, desativar um e ver as sessões dele apagadas; tentar desativar o último ativo e ver a recusa; reativar e entrar de novo.

---

### P1: Primeiro admin por variáveis de ambiente

**User Story**: Como dono da plataforma, quero que o primeiro admin seja criado a partir de variáveis de ambiente, para entrar no painel sem acesso ao banco.

**Why P1**: Sem um primeiro admin, ninguém consegue convidar os outros.

**Acceptance Criteria**:

1. **ADMAUTH-35** WHEN o web sobe sem nenhum usuário de papel `admin` e com `ADMIN_EMAIL` e `ADMIN_SENHA` válidos THEN o sistema SHALL criar um admin ativo com esse e-mail, a senha em Argon2id e o nome `ADMIN_NOME` (ou "Administrador").
2. **ADMAUTH-36** WHILE já existe pelo menos um usuário de papel `admin`, the system SHALL ignorar `ADMIN_EMAIL`, `ADMIN_SENHA` e `ADMIN_NOME` na subida.
3. **ADMAUTH-37** IF `ADMIN_SENHA` tem menos de 12 ou mais de 128 caracteres, `ADMIN_EMAIL` não tem formato de e-mail, ou o e-mail já é de um aluno THEN o sistema SHALL não criar o admin, registrar o motivo no log (sem a senha) e subir normalmente.
4. **ADMAUTH-38** IF duas instâncias do web sobem ao mesmo tempo sem admin THEN o sistema SHALL criar um único admin.
5. **ADMAUTH-39** WHERE `ADMIN_EMAIL` ou `ADMIN_SENHA` não estão definidas, the system SHALL subir sem criar admin e sem erro.

**Independent Test**: subir o web contra `kofi_test` vazio com as variáveis, entrar com elas; subir de novo com outra senha e ver que nada muda.

---

### P1: Cliente de e-mail único

**User Story**: Como dev, quero um único cliente de e-mail, para todo e-mail da plataforma sair do mesmo lugar.

**Why P1**: O convite e a redefinição precisam enviar e-mail; as features seguintes reutilizam o cliente.

**Acceptance Criteria**:

1. **ADMAUTH-40** WHEN o sistema envia um e-mail com `RESEND_API_KEY` definida THEN o cliente SHALL chamar o Resend com o remetente `EMAIL_REMETENTE`, o destinatário, o assunto, o HTML, o texto e uma `Idempotency-Key` própria da mensagem.
2. **ADMAUTH-41** IF o Resend responde erro ou a rede falha THEN o cliente SHALL repetir até 3 tentativas no total com a mesma `Idempotency-Key` e, se todas falham, devolver a falha a quem chamou e enviá-la ao Sentry sem o corpo do e-mail.
3. **ADMAUTH-42** WHERE `RESEND_API_KEY` ou `EMAIL_REMETENTE` não está definida, the sistema SHALL subir normalmente e recusar o convite com "O envio de e-mails não está configurado." sem criar convite.
4. **ADMAUTH-54** WHERE `RESEND_API_KEY` ou `EMAIL_REMETENTE` não está definida, WHEN um admin ativo pede a redefinição de senha THEN o sistema SHALL mostrar a mensagem de ADMAUTH-24, não enviar e-mail e registrar no log o aviso "envio de e-mail não configurado", sem o e-mail nem o link.

---

### P2: Ver a auditoria

**User Story**: Como admin, quero ver o registro das ações de gestão, para saber quem fez o quê e quando.

**Why P2**: A PRD pede o log em `auditoria`; o dono pediu a tela (Q5).

**Acceptance Criteria**:

1. **ADMAUTH-43** WHEN um admin abre "Auditoria" (`/admin/auditoria`) THEN o sistema SHALL listar as linhas de `auditoria` da mais nova para a mais antiga, 50 por página, com data e hora em Brasília, quem fez (nome e e-mail, ou "Sistema" sem ator), a ação em português e o alvo.
2. **ADMAUTH-44** WHEN um admin abre uma linha da auditoria THEN o sistema SHALL mostrar os valores de antes e depois dela.
3. **ADMAUTH-45** IF não há nenhuma linha na auditoria THEN a tela SHALL mostrar "Nenhuma ação registrada ainda."
4. **ADMAUTH-47** WHEN um convite é criado ou aceito, um admin é desativado, reativado ou criado pela variável de ambiente, ou uma senha é redefinida THEN o sistema SHALL gravar uma linha em `auditoria` com o ator (quando houver), a ação, o admin ou convite afetado, antes e depois, e o IP.

---

### P1: Nada de segredo vaza

**Acceptance Criteria**:

1. **ADMAUTH-46** The system SHALL não gravar senha, hash de senha, token de convite ou de redefinição, nem o link com o token, em log, `auditoria`, Sentry ou resposta de API; o token aparece só no e-mail enviado ao destinatário.

---

## Sources

- `docs/engenharia/PRD_Kofi_CACD_v2.1.md` - REQ-015 (login separado, senha ≥ 12 com Argon2, bloqueio de 15 min após 5 falhas, expiração em 8 h de inatividade, convite de 48 h, último admin ativo, auditoria); NFR-006 (Argon2, rate-limit em auth); NFR-018 (SPF, DKIM, DMARC, até 3 retentativas).
- `docs/engenharia/roteiro-onda-1.md` - linha da `req-015-auth-admin` e perguntas 23 e 24.
- `.specs/STATE.md` - AD-002 (contas separadas por papel), AD-004 (rate-limit no Postgres).
- `.specs/features/req-000a-fundacao/spec.md` - BASE-13, BASE-18, BASE-24 a BASE-34 (login por e-mail e senha, `convites_admin`, `rotaAdmin`).
- `.specs/features/req-000b-casca-e-design-system/spec.md` - CASCA-17 a CASCA-21 (menu e acesso da área Admin).
- O protótipo `04_Prototipo_Interativo_Kofi_CACD_ABRA_AQUI.html` não desenha telas do Admin: os critérios das telas são de resultado, e o layout segue o design system.
