# req-029-controle-acesso proofs

**HEAD**: e7db579
**Tree**: clean
**Shell**: C:/Program Files/Git\bin\bash.exe -o pipefail
**Result**: 48 pass, 0 fail

| Check | Proof | Result |
| --- | --- | --- |
| ACESSO-01 | `run unidade` | pass |
| ACESSO-02 | `run unidade` | pass |
| ACESSO-03 | `run unidade` | pass |
| ACESSO-04 | `run unidade` | pass |
| ACESSO-05 | `run unidade` | pass |
| ACESSO-06 | `run unidade` | pass |
| ACESSO-07 | `run unidade` | pass |
| ACESSO-08 | `run unidade` | pass |
| ACESSO-09 | `run unidade` | pass |
| ACESSO-10 | `run unidade` | pass |
| ACESSO-11 | `run unidade` | pass |
| ACESSO-12 | `run unidade` | pass |
| ACESSO-13 | `run unidade` | pass |
| ACESSO-14 | `run unidade` | pass |
| ACESSO-15 | `run integracao` | pass |
| ACESSO-16 | `run unidade` | pass |
| ACESSO-17 | `run integracao` | pass |
| ACESSO-18 | `run integracao` | pass |
| ACESSO-41 | `run integracao` | pass |
| ACESSO-19 | `run unidade` | pass |
| ACESSO-20 | `run unidade` | pass |
| ACESSO-21 | `run unidade` | pass |
| ACESSO-22 | `run unidade` | pass |
| ACESSO-23 | `run integracao` | pass |
| ACESSO-24 | `run unidade` | pass |
| ACESSO-25 | `run unidade` | pass |
| ACESSO-26 | `run unidade` | pass |
| ACESSO-27 | `run unidade` | pass |
| ACESSO-28 | `run unidade` | pass |
| ACESSO-29 | `run unidade` | pass |
| ACESSO-30 | `run unidade` | pass |
| ACESSO-31 | `run integracao` | pass |
| ACESSO-32 | `run unidade` | pass |
| ACESSO-33 | `run integracao` | pass |
| ACESSO-34 | `run unidade` | pass |
| ACESSO-35 | `run unidade` | pass |
| ACESSO-36 | `run integracao` | pass |
| ACESSO-37 | `run integracao` | pass |
| ACESSO-42 | `run integracao` | pass |
| ACESSO-38 | `run integracao` | pass |
| ACESSO-39 | `run integracao` | pass |
| ACESSO-40 | `run integracao` | pass |
| Build | `pnpm build` | pass |
| Build | `pnpm typecheck` | pass |
| Build | `pnpm lint` | pass |
| Build | `pnpm test` | pass |
| Build | `pnpm jscpd` | pass |
| Build | `pnpm knip` | pass |

## Output

`Run unidade` - exit 0

```
 ✓ |unidade| ferramentas/lint.test.ts > pnpm lint > CASCA-03 cor solta em .tsx de apps/web e packages/ui > CASCA-03 falha com cor-hexadecimal.tsx em apps/web/app/exemplo.tsx, citando a linha 259ms
 ✓ |unidade| ferramentas/lint.test.ts > pnpm lint > CASCA-03 cor solta em .tsx de apps/web e packages/ui > CASCA-03 falha com cor-rgb.tsx em apps/web/app/exemplo.tsx, citando a linha 17ms
 ✓ |unidade| ferramentas/lint.test.ts > pnpm lint > CASCA-03 cor solta em .tsx de apps/web e packages/ui > CASCA-03 falha com valor-arbitrario.tsx em apps/web/app/exemplo.tsx, citando a linha 13ms
 ✓ |unidade| ferramentas/lint.test.ts > pnpm lint > CASCA-03 cor solta em .tsx de apps/web e packages/ui > CASCA-03 falha com cor-hexadecimal.tsx em packages/ui/src/componentes/exemplo.tsx, citando a linha 21ms
 ✓ |unidade| ferramentas/lint.test.ts > pnpm lint > CASCA-03 cor solta em .tsx de apps/web e packages/ui > CASCA-03 falha com cor-rgb.tsx em packages/ui/src/componentes/exemplo.tsx, citando a linha 12ms
 ✓ |unidade| ferramentas/lint.test.ts > pnpm lint > CASCA-03 cor solta em .tsx de apps/web e packages/ui > CASCA-03 falha com valor-arbitrario.tsx em packages/ui/src/componentes/exemplo.tsx, citando a linha 15ms
 ✓ |unidade| ferramentas/lint.test.ts > pnpm lint > CASCA-03 cor solta em .tsx de apps/web e packages/ui > CASCA-03 aceita tokens, variante data-[...]: , variável (--x) e âncora #conteudo em apps/web/app/exemplo.tsx 11ms
 ✓ |unidade| ferramentas/lint.test.ts > pnpm lint > CASCA-03 cor solta em .tsx de apps/web e packages/ui > CASCA-03 aceita tokens, variante data-[...]: , variável (--x) e âncora #conteudo em packages/ui/src/componentes/exemplo.tsx 10ms
 ✓ |unidade| ferramentas/lint.test.ts > pnpm lint > CASCA-03 cor solta em .tsx de apps/web e packages/ui > CASCA-03 pnpm lint imprime arquivo:linha do erro 24ms
 ✓ |unidade| ferramentas/lint.test.ts > pnpm lint > BASE-14 falha quando apps/web/app importa @kofi/core/cripto 10ms

 Test Files  26 passed (26)
      Tests  182 passed (182)
   Start at  10:42:28
   Duration  11.67s (import 34%, environment 33%, tests 31%, transform 1%)
```

`Run integracao` - exit 0

```

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-23T13:43:22.845Z WARN [Better Auth]: Invalid password

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-23T13:43:22.897Z WARN [Better Auth]: Invalid password

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-23T13:43:22.959Z WARN [Better Auth]: Invalid password

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-23T13:43:23.032Z WARN [Better Auth]: Invalid password

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-23T13:43:23.101Z WARN [Better Auth]: Invalid password
```
