# req-017b-arvore-edicao-admin proofs

**HEAD**: bc076b7
**Tree**: clean
**Shell**: C:/Program Files/Git\bin\bash.exe -o pipefail
**Result**: 32 pass, 0 fail

| Check | Proof | Result |
| --- | --- | --- |
| ARVORE-32 | `run unidade` | pass |
| ARVORE-33 | `run unidade` | pass |
| ARVORE-34 | `run unidade` | pass |
| ARVORE-35 | `run unidade` | pass |
| ARVORE-36 | `run unidade` | pass |
| ARVORE-37 | `run integracao` | pass |
| ARVORE-38 | `run integracao` | pass |
| ARVORE-39 | `run integracao` | pass |
| ARVORE-40 | `run unidade` | pass |
| ARVORE-41 | `run unidade` | pass |
| ARVORE-42 | `run unidade` | pass |
| ARVORE-43 | `run unidade` | pass |
| ARVORE-44 | `run unidade` | pass |
| ARVORE-45 | `run integracao` | pass |
| ARVORE-46 | `run unidade` | pass |
| ARVORE-47 | `run integracao` | pass |
| ARVORE-48 | `run integracao` | pass |
| ARVORE-49 | `run unidade` | pass |
| ARVORE-50 | `run unidade` | pass |
| ARVORE-51 | `run unidade` | pass |
| ARVORE-52 | `run integracao` | pass |
| ARVORE-53 | `run integracao` | pass |
| ARVORE-54 | `run integracao` | pass |
| ARVORE-55 | `run integracao` | pass |
| ARVORE-56 | `run integracao` | pass |
| ARVORE-57 | `run integracao` | pass |
| Build | `pnpm build` | pass |
| Build | `pnpm typecheck` | pass |
| Build | `pnpm lint` | pass |
| Build | `pnpm test` | pass |
| Build | `pnpm jscpd` | pass |
| Build | `pnpm knip` | pass |

## Output

`Run unidade` - exit 0

```
 ✓ |unidade| apps/web/app/_publico/aviso-do-motivo.test.tsx > aviso da volta do login Google em / > AUTH-07 ?error=account_not_linked mostra o aviso geral 9ms
 ✓ |unidade| apps/web/app/_publico/aviso-do-motivo.test.tsx > aviso da volta do login Google em / > AUTH-08 ?error=conta_desativada mostra o aviso da conta desativada 9ms
 ✓ |unidade| apps/web/app/_publico/aviso-do-motivo.test.tsx > aviso da volta do login Google em / > AUTH-09 ?error=access_denied mostra o aviso geral, nunca o valor recebido 14ms
 ✓ |unidade| apps/web/app/_publico/aviso-do-motivo.test.tsx > aviso da volta do login Google em / > AUTH-09 ?error=state_not_found mostra o aviso geral, nunca o valor recebido 10ms
 ✓ |unidade| apps/web/app/_publico/aviso-do-motivo.test.tsx > aviso da volta do login Google em / > AUTH-09 ?error=<b>invasor</b> mostra o aviso geral, nunca o valor recebido 9ms
 ✓ |unidade| apps/web/app/admin/(painel)/planos/tela-planos.test.tsx > TelaPlanos > PLANOS-01 mostra o concurso, os 2 Passaportes com o preço cheio gravado e o desconto do Pix 243ms
 ✓ |unidade| apps/web/navegacao/termos-proibidos.test.ts > termos proibidos > CASCA-34 a busca acha o termo como palavra inteira e ignora palavras que só o contêm 7ms
 ✓ |unidade| apps/web/navegacao/termos-proibidos.test.ts > termos proibidos > CASCA-34 nenhum texto do catálogo nem rótulo do menu traz "Alice", "Elora", "nós", "folhas", "Atlas" ou "Âncoras" 6ms

 Test Files  76 passed (76)
      Tests  616 passed (616)
   Start at  23:57:19
   Duration  42.39s (import 65%, tests 20%, environment 14%, transform 1%)

Not implemented: navigation to another Document
```

`Run integracao` - exit 0

```

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-29T03:00:04.320Z WARN [Better Auth]: User not found

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-29T03:00:04.367Z WARN [Better Auth]: User not found

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-29T03:00:04.409Z WARN [Better Auth]: User not found

stderr | apps/web/app/admin/(acesso)/entrar/entrar.integration.test.tsx > login do Admin > ADMAUTH-03 e-mail inexistente, senha errada ou e-mail de aluno recebem a mesma resposta, sem sessão > ADMAUTH-03 senha errada
2026-12-29T03:00:12.224Z WARN [Better Auth]: Invalid password

stderr | apps/web/app/admin/(acesso)/entrar/entrar.integration.test.tsx > login do Admin > ADMAUTH-03 e-mail inexistente, senha errada ou e-mail de aluno recebem a mesma resposta, sem sessão > ADMAUTH-03 e-mail que não existe
2026-12-29T03:00:12.279Z WARN [Better Auth]: User not found
```
