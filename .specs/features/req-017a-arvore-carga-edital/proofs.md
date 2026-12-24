# req-017a-arvore-carga-edital proofs

**HEAD**: f887da0
**Tree**: clean
**Shell**: C:/Program Files/Git\bin\bash.exe -o pipefail
**Result**: 37 pass, 0 fail

| Check | Proof | Result |
| --- | --- | --- |
| C1 | `walk feito pelo dono na kofi (só ele escreve nessa base fora das migrations), com o worker rodando` | pass (Walked) |
| ARVORE-01 | `run unidade` | pass |
| ARVORE-02 | `run unidade` | pass |
| ARVORE-03 | `run integracao` | pass |
| ARVORE-04 | `run unidade` | pass |
| ARVORE-05 | `run integracao` | pass |
| ARVORE-06 | `run integracao` | pass |
| ARVORE-07 | `run integracao` | pass |
| ARVORE-08 | `run unidade` | pass |
| ARVORE-09 | `run unidade` | pass |
| ARVORE-10 | `run unidade` | pass |
| ARVORE-11 | `run unidade` | pass |
| ARVORE-12 | `run unidade` | pass |
| ARVORE-30 | `run unidade` | pass |
| ARVORE-13 | `run unidade` | pass |
| ARVORE-14 | `run unidade` | pass |
| ARVORE-15 | `run unidade` | pass |
| ARVORE-16 | `run unidade` | pass |
| ARVORE-17 | `run integracao` | pass |
| ARVORE-25 | `run unidade` | pass |
| ARVORE-26 | `run unidade` | pass |
| ARVORE-27 | `run integracao` | pass |
| ARVORE-28 | `run integracao` | pass |
| ARVORE-29 | `run integracao` | pass |
| ARVORE-18 | `run integracao` | pass |
| ARVORE-19 | `run unidade` | pass |
| ARVORE-20 | `run integracao` | pass |
| ARVORE-21 | `run integracao` | pass |
| ARVORE-22 | `run integracao` | pass |
| ARVORE-23 | `run unidade` | pass |
| ARVORE-24 | `run unidade` | pass |
| Build | `pnpm build` | pass |
| Build | `pnpm typecheck` | pass |
| Build | `pnpm lint` | pass |
| Build | `pnpm test` | pass |
| Build | `pnpm jscpd` | pass |
| Build | `pnpm knip` | pass |

## Output

`Run unidade` - exit 0

```
 ✓ |unidade| ferramentas/lint.test.ts > pnpm lint > CASCA-03 cor solta em .tsx de apps/web e packages/ui > CASCA-03 falha com valor-arbitrario.tsx em apps/web/app/exemplo.tsx, citando a linha 30ms
 ✓ |unidade| ferramentas/lint.test.ts > pnpm lint > CASCA-03 cor solta em .tsx de apps/web e packages/ui > CASCA-03 falha com cor-hexadecimal.tsx em packages/ui/src/componentes/exemplo.tsx, citando a linha 15ms
 ✓ |unidade| ferramentas/lint.test.ts > pnpm lint > CASCA-03 cor solta em .tsx de apps/web e packages/ui > CASCA-03 falha com cor-rgb.tsx em packages/ui/src/componentes/exemplo.tsx, citando a linha 10ms
 ✓ |unidade| ferramentas/lint.test.ts > pnpm lint > CASCA-03 cor solta em .tsx de apps/web e packages/ui > CASCA-03 falha com valor-arbitrario.tsx em packages/ui/src/componentes/exemplo.tsx, citando a linha 8ms
 ✓ |unidade| ferramentas/lint.test.ts > pnpm lint > CASCA-03 cor solta em .tsx de apps/web e packages/ui > CASCA-03 aceita tokens, variante data-[...]: , variável (--x) e âncora #conteudo em apps/web/app/exemplo.tsx 25ms
 ✓ |unidade| ferramentas/lint.test.ts > pnpm lint > CASCA-03 cor solta em .tsx de apps/web e packages/ui > CASCA-03 aceita tokens, variante data-[...]: , variável (--x) e âncora #conteudo em packages/ui/src/componentes/exemplo.tsx 10ms
 ✓ |unidade| ferramentas/lint.test.ts > pnpm lint > CASCA-03 cor solta em .tsx de apps/web e packages/ui > CASCA-03 pnpm lint imprime arquivo:linha do erro 54ms
 ✓ |unidade| ferramentas/lint.test.ts > pnpm lint > BASE-14 falha quando apps/web/app importa @kofi/core/cripto 21ms

 Test Files  53 passed (53)
      Tests  418 passed (418)
   Start at  11:43:41
   Duration  53.21s (import 56%, tests 33%, environment 10%, transform 1%)

Not implemented: navigation to another Document
```

`Run integracao` - exit 0

```

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-24T14:46:15.162Z WARN [Better Auth]: User not found

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-24T14:46:15.206Z WARN [Better Auth]: User not found

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-24T14:46:15.273Z WARN [Better Auth]: User not found

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-24T14:46:15.340Z WARN [Better Auth]: User not found

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-24T14:46:15.411Z WARN [Better Auth]: User not found
```
