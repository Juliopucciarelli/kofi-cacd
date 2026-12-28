# req-023a-planos-e-precos proofs

**HEAD**: 744b49c
**Tree**: clean
**Shell**: C:/Program Files/Git\bin\bash.exe -o pipefail
**Result**: 25 pass, 0 fail

| Check | Proof | Result |
| --- | --- | --- |
| PLANOS-01 | `run unidade` | pass |
| PLANOS-02 | `run unidade` | pass |
| PLANOS-03 | `run unidade` | pass |
| PLANOS-04 | `run unidade` | pass |
| PLANOS-05 | `run unidade` | pass |
| PLANOS-06 | `run unidade` | pass |
| PLANOS-07 | `run unidade` | pass |
| PLANOS-08 | `run unidade` | pass |
| PLANOS-09 | `run integracao` | pass |
| PLANOS-10 | `run integracao` | pass |
| PLANOS-11 | `run unidade` | pass |
| PLANOS-12 | `run integracao` | pass |
| PLANOS-13 | `run integracao` | pass |
| PLANOS-19 | `run unidade` | pass |
| PLANOS-14 | `run integracao` | pass |
| PLANOS-15 | `run integracao` | pass |
| PLANOS-16 | `run integracao` | pass |
| PLANOS-17 | `run unidade` | pass |
| PLANOS-18 | `run integracao` | pass |
| Build | `pnpm build` | pass |
| Build | `pnpm typecheck` | pass |
| Build | `pnpm lint` | pass |
| Build | `pnpm test` | pass |
| Build | `pnpm jscpd` | pass |
| Build | `pnpm knip` | pass |

## Output

`Run unidade` - exit 0

```
 ✓ |unidade| apps/web/app/_publico/aviso-do-motivo.test.tsx > aviso da volta do login Google em / > AUTH-06 ?error=email_nao_verificado mostra o aviso do e-mail não verificado 13ms
 ✓ |unidade| apps/web/app/_publico/aviso-do-motivo.test.tsx > aviso da volta do login Google em / > AUTH-07 ?error=account_not_linked mostra o aviso geral 11ms
 ✓ |unidade| apps/web/app/_publico/aviso-do-motivo.test.tsx > aviso da volta do login Google em / > AUTH-08 ?error=conta_desativada mostra o aviso da conta desativada 10ms
 ✓ |unidade| apps/web/app/_publico/aviso-do-motivo.test.tsx > aviso da volta do login Google em / > AUTH-09 ?error=access_denied mostra o aviso geral, nunca o valor recebido 5ms
 ✓ |unidade| apps/web/app/_publico/aviso-do-motivo.test.tsx > aviso da volta do login Google em / > AUTH-09 ?error=state_not_found mostra o aviso geral, nunca o valor recebido 6ms
 ✓ |unidade| apps/web/app/_publico/aviso-do-motivo.test.tsx > aviso da volta do login Google em / > AUTH-09 ?error=<b>invasor</b> mostra o aviso geral, nunca o valor recebido 5ms
 ✓ |unidade| apps/web/navegacao/termos-proibidos.test.ts > termos proibidos > CASCA-34 a busca acha o termo como palavra inteira e ignora palavras que só o contêm 2ms
 ✓ |unidade| apps/web/navegacao/termos-proibidos.test.ts > termos proibidos > CASCA-34 nenhum texto do catálogo nem rótulo do menu traz "Alice", "Elora", "nós", "folhas", "Atlas" ou "Âncoras" 2ms

 Test Files  72 passed (72)
      Tests  599 passed (599)
   Start at  11:23:24
   Duration  35.91s (import 64%, tests 23%, environment 12%, transform 1%)

Not implemented: navigation to another Document
```

`Run integracao` - exit 0

```

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-28T14:26:35.418Z WARN [Better Auth]: User not found

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-28T14:26:35.447Z WARN [Better Auth]: User not found

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-28T14:26:35.477Z WARN [Better Auth]: User not found

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-28T14:26:35.518Z WARN [Better Auth]: User not found

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-28T14:26:35.555Z WARN [Better Auth]: User not found
```
