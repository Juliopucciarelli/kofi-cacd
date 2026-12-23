# req-015-auth-admin verification

verified_sha: 65a4650edbcd0e4baa694d5a8c901f9ecd32f4db
fix_pass_sha: 7f272b9ed1a3e1a0568c9d629b8de13baa418825
**Verdict**: FAIL
**Proofs**: `proofs.md` at 65a4650
**Verifier**: independent sub-agent (author != verifier)

## Findings

| Finding | Probe | Fix | Closed |
| --- | --- | --- | --- |
| Logins com senha errada que já estavam em andamento quando o bloqueio caiu respondem 401 "E-mail ou senha incorretos." e somam tentativa com `bloqueado_ate` no futuro. A ADMAUTH-05 pede a mensagem do bloqueio (423), sem somar tentativa. Na prática, uma rajada consegue conferir mais de 5 senhas, e o 401 diz ao atacante quais delas estão erradas mesmo com a conta já bloqueada. | Admin novo, 12 `POST /sign-in/email` com senha errada em paralelo (IPs distintos), em HEAD: status `[401,401,423,401,401,423,423,423,423,423,401,401]`, terminando com `bloqueado_ate` = agora + 15 min e `tentativas_falhas = 2`. Ou seja, 2 falhas foram contadas com o bloqueio já valendo, e cada uma recebeu 401 (só `novo >= 5` responde 423). Esperado: toda falha processada depois do bloqueio responde 423 e `tentativas_falhas` continua 0. | Em `registrarFalhaLogin` (`packages/db/src/consultas/login-admin.ts`): quando `bloqueado_ate > agora`, não mexer em `tentativas_falhas` nem em `bloqueado_ate` e devolver `bloqueado = true`. Assim `contarFalha` responde `acesso_bloqueado`. Transformar a sonda (rajada em paralelo) em teste da ADMAUTH-05. | 6d52be0 (correção e os dois testes da ADMAUTH-05, vermelhos sem ela) e 7f272b9 (setup do teste sem clone) |

## Notes

- Um admin bloqueado continua usando o Admin com uma sessão que já estava aberta. Sonda: login com a senha certa, depois 5 senhas erradas (a 5ª deu 423) e uma chamada a uma `rotaAdmin` com o cookie antigo, que respondeu 200. A ADMAUTH-05 trata só do login, e apagar as sessões no bloqueio deixaria qualquer pessoa derrubar um admin errando 5 vezes. Por isso fica como nota. O texto de N1 ("bloqueado... conseguir usar o Admin") pode ser lido de forma mais ampla; vale o dono confirmar.
- Corrida de checagem e uso (TOCTOU) do ator desativado: uma requisição de B que já passou por `obterSessaoValida` termina depois de A desativar B. Por exemplo, B desativa C enquanto é desativado; B nunca é o último ativo, então a regra do último admin se mantém. A janela é de milissegundos. Sem sonda.
- `/admin/redefinir-senha?token=<usado ou vencido>`, aberto direto (recarga ou histórico), mostra o formulário. O aviso de ADMAUTH-28 só aparece depois do envio. O link do e-mail passa pelo `GET /api/auth/reset-password/<token>` do Better Auth, que confere o token e manda para `?error=INVALID_TOKEN`, então o link em si se comporta como a spec pede.
- Admin bloqueado e depois desativado dentro dos 15 min, com a senha certa, ouve a mensagem do bloqueio, não a de "conta desativada": o bloqueio é conferido antes de `ativo`. A spec não define a ordem entre ADMAUTH-05 e ADMAUTH-08.
- O limite por IP do login, da redefinição e da rota pública, e o IP gravado na auditoria, vêm do primeiro valor de `x-forwarded-for`. Sem um proxy confiável que reescreva o cabeçalho, o cliente pode falsificá-lo. É herança de BASE-30 e AD-012, fora do diff.
- Em `confirmarConviteEnviado`, `(created_at, id) < (criadoEm, id)` compara o `created_at` em microssegundos com `criadoEm`, que o Prisma lê com milissegundos. Um convite anterior criado no mesmo milissegundo que o novo não seria invalidado. Na prática não acontece, porque há um envio de e-mail entre dois convites.
- Itens conferidos lendo o código, sem achado:
  - Consumo atômico do token de redefinição (`consumeVerificationValue` do Better Auth 1.7.31).
  - Aceite de convite e desativação em série sob `pg_advisory_xact_lock`, com `UPDATE` condicional.
  - Erros de rede e timeout do SDK `resend` 6.50.1 voltam como `{ error }`, então as 3 tentativas valem também para a rede.
  - Inatividade de 8 h conferida no `hooks.before`, que cobre o proxy, os layouts, `rotaAdmin` e `/api/auth/*`.
  - A limpeza de URL e de `referer` no Sentry cobre `/admin/convite/<token>` e `/reset-password/<token>`.
  - Nenhum token, senha ou hash sai em resposta de API ou na auditoria.
