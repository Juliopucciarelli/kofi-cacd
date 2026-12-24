# req-017a-arvore-carga-edital proofs

**HEAD**: f66c600
**Tree**: clean
**Shell**: C:/Program Files/Git\bin\bash.exe -o pipefail
**Result**: 38 pass, 0 fail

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
| ARVORE-29 | `run unidade` | pass |
| ARVORE-31 | `run unidade` | pass |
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
 ✓ |unidade| ferramentas/lint.test.ts > pnpm lint > CASCA-03 cor solta em .tsx de apps/web e packages/ui > CASCA-03 falha com cor-hexadecimal.tsx em packages/ui/src/componentes/exemplo.tsx, citando a linha 17ms
 ✓ |unidade| ferramentas/lint.test.ts > pnpm lint > CASCA-03 cor solta em .tsx de apps/web e packages/ui > CASCA-03 falha com cor-rgb.tsx em packages/ui/src/componentes/exemplo.tsx, citando a linha 14ms
 ✓ |unidade| ferramentas/lint.test.ts > pnpm lint > CASCA-03 cor solta em .tsx de apps/web e packages/ui > CASCA-03 falha com valor-arbitrario.tsx em packages/ui/src/componentes/exemplo.tsx, citando a linha 13ms
 ✓ |unidade| ferramentas/lint.test.ts > pnpm lint > CASCA-03 cor solta em .tsx de apps/web e packages/ui > CASCA-03 aceita tokens, variante data-[...]: , variável (--x) e âncora #conteudo em apps/web/app/exemplo.tsx 35ms
 ✓ |unidade| ferramentas/lint.test.ts > pnpm lint > CASCA-03 cor solta em .tsx de apps/web e packages/ui > CASCA-03 aceita tokens, variante data-[...]: , variável (--x) e âncora #conteudo em packages/ui/src/componentes/exemplo.tsx 10ms
 ✓ |unidade| ferramentas/lint.test.ts > pnpm lint > CASCA-03 cor solta em .tsx de apps/web e packages/ui > CASCA-03 pnpm lint imprime arquivo:linha do erro 49ms
 ✓ |unidade| ferramentas/lint.test.ts > pnpm lint > BASE-14 falha quando apps/web/app importa @kofi/core/cripto 19ms

 Test Files  53 passed (53)
      Tests  425 passed (425)
   Start at  12:10:55
   Duration  52.45s (import 55%, tests 31%, environment 13%, transform 1%)

Not implemented: navigation to another Document
```

`Run integracao` - exit 0

```

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-24T15:13:30.020Z WARN [Better Auth]: User not found

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-24T15:13:30.071Z WARN [Better Auth]: User not found

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-24T15:13:30.127Z WARN [Better Auth]: User not found

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-24T15:13:30.192Z WARN [Better Auth]: User not found

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-24T15:13:30.251Z WARN [Better Auth]: User not found
```
