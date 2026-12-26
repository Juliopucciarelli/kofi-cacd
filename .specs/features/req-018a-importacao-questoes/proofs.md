# req-018a-importacao-questoes proofs

**HEAD**: 24b283c
**Tree**: clean
**Shell**: C:/Program Files/Git\bin\bash.exe -o pipefail
**Result**: 38 pass, 1 fail

| Check | Proof | Result |
| --- | --- | --- |
| C1 | `walk feito pelo dono na kofi (só ele escreve nessa base fora das migrations), com o worker rodando` | pass (Walked) |
| C2 | `o relatório gerado pelo script de conversão fora do repositório, lido pelo dono antes da C1` | **fail** |
| IMPQ-01 | `run integracao` | pass |
| IMPQ-02 | `run unidade` | pass |
| IMPQ-03 | `run integracao` | pass |
| IMPQ-04 | `run integracao` | pass |
| IMPQ-05 | `run integracao` | pass |
| IMPQ-06 | `run unidade` | pass |
| IMPQ-07 | `run integracao` | pass |
| IMPQ-08 | `run integracao` | pass |
| IMPQ-09 | `run integracao` | pass |
| IMPQ-10 | `run integracao` | pass |
| IMPQ-11 | `run integracao` | pass |
| IMPQ-12 | `run unidade` | pass |
| IMPQ-13 | `run unidade` | pass |
| IMPQ-14 | `run unidade` | pass |
| IMPQ-15 | `run unidade` | pass |
| IMPQ-16 | `run integracao` | pass |
| IMPQ-17 | `run unidade` | pass |
| IMPQ-18 | `run unidade` | pass |
| IMPQ-19 | `run integracao` | pass |
| IMPQ-20 | `run integracao` | pass |
| IMPQ-21 | `run integracao` | pass |
| IMPQ-25 | `run unidade` | pass |
| IMPQ-27 | `run integracao` | pass |
| IMPQ-28 | `run unidade` | pass |
| IMPQ-29 | `run unidade` | pass |
| IMPQ-30 | `run integracao` | pass |
| IMPQ-31 | `run integracao` | pass |
| IMPQ-22 | `run integracao` | pass |
| IMPQ-23 | `run unidade` | pass |
| IMPQ-24 | `run unidade` | pass |
| IMPQ-26 | `run unidade` | pass |
| Build | `pnpm build` | pass |
| Build | `pnpm typecheck` | pass |
| Build | `pnpm lint` | pass |
| Build | `pnpm test` | pass |
| Build | `pnpm jscpd` | pass |
| Build | `pnpm knip` | pass |

## Output

`Run unidade` - exit 0

```
 ✓ |unidade| apps/web/app/_publico/aviso-do-motivo.test.tsx > aviso da volta do login Google em / > AUTH-06 ?error=email_nao_verificado mostra o aviso do e-mail não verificado 4ms
 ✓ |unidade| apps/web/app/_publico/aviso-do-motivo.test.tsx > aviso da volta do login Google em / > AUTH-07 ?error=account_not_linked mostra o aviso geral 4ms
 ✓ |unidade| apps/web/app/_publico/aviso-do-motivo.test.tsx > aviso da volta do login Google em / > AUTH-08 ?error=conta_desativada mostra o aviso da conta desativada 4ms
 ✓ |unidade| apps/web/app/_publico/aviso-do-motivo.test.tsx > aviso da volta do login Google em / > AUTH-09 ?error=access_denied mostra o aviso geral, nunca o valor recebido 4ms
 ✓ |unidade| apps/web/app/_publico/aviso-do-motivo.test.tsx > aviso da volta do login Google em / > AUTH-09 ?error=state_not_found mostra o aviso geral, nunca o valor recebido 4ms
 ✓ |unidade| apps/web/app/_publico/aviso-do-motivo.test.tsx > aviso da volta do login Google em / > AUTH-09 ?error=<b>invasor</b> mostra o aviso geral, nunca o valor recebido 4ms
 ✓ |unidade| apps/web/navegacao/termos-proibidos.test.ts > termos proibidos > CASCA-34 a busca acha o termo como palavra inteira e ignora palavras que só o contêm 2ms
 ✓ |unidade| apps/web/navegacao/termos-proibidos.test.ts > termos proibidos > CASCA-34 nenhum texto do catálogo nem rótulo do menu traz "Alice", "Elora", "nós", "folhas", "Atlas" ou "Âncoras" 2ms

 Test Files  57 passed (57)
      Tests  511 passed (511)
   Start at  12:32:48
   Duration  20.78s (import 63%, tests 22%, environment 14%, transform 1%)

Not implemented: navigation to another Document
```

`Run integracao` - exit 0

```

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-25T15:34:54.476Z WARN [Better Auth]: User not found

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-25T15:34:54.511Z WARN [Better Auth]: User not found

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-25T15:34:54.550Z WARN [Better Auth]: User not found

stderr | apps/web/app/admin/(acesso)/entrar/entrar.integration.test.tsx > login do Admin > ADMAUTH-03 e-mail inexistente, senha errada ou e-mail de aluno recebem a mesma resposta, sem sessão > ADMAUTH-03 senha errada
2026-12-25T15:35:03.180Z WARN [Better Auth]: Invalid password

stderr | apps/web/app/admin/(acesso)/entrar/entrar.integration.test.tsx > login do Admin > ADMAUTH-03 e-mail inexistente, senha errada ou e-mail de aluno recebem a mesma resposta, sem sessão > ADMAUTH-03 e-mail que não existe
2026-12-25T15:35:03.229Z WARN [Better Auth]: User not found
```

`o relatório gerado pelo script de conversão fora do repositório, lido pelo dono antes da C1` - exit 127

```
/usr/bin/bash: line 1: o: command not found
```
