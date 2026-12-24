# req-001-login-google-lgpd proofs

**HEAD**: d17a5ae
**Tree**: dirty - packages/db/.agents/, packages/db/.claude/, packages/db/.windsurf/, packages/db/skills-lock.json
**Shell**: C:/Program Files/Git\bin\bash.exe -o pipefail
**Result**: 31 pass, 0 fail

| Check | Proof | Result |
| --- | --- | --- |
| C1 | `walk pnpm --filter web dev, janela a 360x780 e a 1440x900, sem sessão` | pass (Walked) |
| C2 | `walk feito pelo dono com GOOGLE_CLIENT_ID e GOOGLE_CLIENT_SECRET preenchidos em apps/web/.env.local ("Esperar ` | pass (Walked) |
| AUTH-01 | `run unidade` | pass |
| AUTH-02 | `run unidade` | pass |
| AUTH-03 | `run integracao` | pass |
| AUTH-04 | `run integracao` | pass |
| AUTH-05 | `run integracao` | pass |
| AUTH-06 | `run unidade` | pass |
| AUTH-07 | `run unidade` | pass |
| AUTH-08 | `run unidade` | pass |
| AUTH-09 | `run unidade` | pass |
| AUTH-10 | `run integracao` | pass |
| AUTH-11 | `run unidade` | pass |
| AUTH-12 | `run integracao` | pass |
| AUTH-13 | `run integracao` | pass |
| AUTH-14 | `run unidade` | pass |
| AUTH-15 | `run integracao` | pass |
| AUTH-16 | `run integracao` | pass |
| AUTH-17 | `run unidade` | pass |
| AUTH-18 | `run integracao` | pass |
| AUTH-19 | `run unidade` | pass |
| AUTH-20 | `run unidade` | pass |
| AUTH-23 | `run unidade` | pass |
| AUTH-21 | `run unidade` | pass |
| AUTH-22 | `run integracao` | pass |
| Build | `pnpm build` | pass |
| Build | `pnpm typecheck` | pass |
| Build | `pnpm lint` | pass |
| Build | `pnpm test` | pass |
| Build | `pnpm jscpd` | pass |
| Build | `pnpm knip` | pass |

## Output

`Run unidade` - exit 0

```
 ✓ |unidade| ferramentas/lint.test.ts > pnpm lint > CASCA-03 cor solta em .tsx de apps/web e packages/ui > CASCA-03 falha com valor-arbitrario.tsx em apps/web/app/exemplo.tsx, citando a linha 41ms
 ✓ |unidade| ferramentas/lint.test.ts > pnpm lint > CASCA-03 cor solta em .tsx de apps/web e packages/ui > CASCA-03 falha com cor-hexadecimal.tsx em packages/ui/src/componentes/exemplo.tsx, citando a linha 18ms
 ✓ |unidade| ferramentas/lint.test.ts > pnpm lint > CASCA-03 cor solta em .tsx de apps/web e packages/ui > CASCA-03 falha com cor-rgb.tsx em packages/ui/src/componentes/exemplo.tsx, citando a linha 12ms
 ✓ |unidade| ferramentas/lint.test.ts > pnpm lint > CASCA-03 cor solta em .tsx de apps/web e packages/ui > CASCA-03 falha com valor-arbitrario.tsx em packages/ui/src/componentes/exemplo.tsx, citando a linha 9ms
 ✓ |unidade| ferramentas/lint.test.ts > pnpm lint > CASCA-03 cor solta em .tsx de apps/web e packages/ui > CASCA-03 aceita tokens, variante data-[...]: , variável (--x) e âncora #conteudo em apps/web/app/exemplo.tsx 33ms
 ✓ |unidade| ferramentas/lint.test.ts > pnpm lint > CASCA-03 cor solta em .tsx de apps/web e packages/ui > CASCA-03 aceita tokens, variante data-[...]: , variável (--x) e âncora #conteudo em packages/ui/src/componentes/exemplo.tsx 8ms
 ✓ |unidade| ferramentas/lint.test.ts > pnpm lint > CASCA-03 cor solta em .tsx de apps/web e packages/ui > CASCA-03 pnpm lint imprime arquivo:linha do erro 37ms
 ✓ |unidade| ferramentas/lint.test.ts > pnpm lint > BASE-14 falha quando apps/web/app importa @kofi/core/cripto 13ms

 Test Files  49 passed (49)
      Tests  374 passed (374)
   Start at  21:06:46
   Duration  54.08s (import 52%, tests 36%, environment 11%, transform 1%)

Not implemented: navigation to another Document
```

`Run integracao` - exit 0

```

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-24T00:08:58.365Z WARN [Better Auth]: User not found

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-24T00:08:58.431Z WARN [Better Auth]: User not found

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-24T00:08:58.488Z WARN [Better Auth]: User not found

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-24T00:08:58.543Z WARN [Better Auth]: User not found

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-24T00:08:58.608Z WARN [Better Auth]: User not found
```
