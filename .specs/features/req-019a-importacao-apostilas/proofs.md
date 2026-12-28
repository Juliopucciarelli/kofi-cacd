# req-019a-importacao-apostilas proofs

**HEAD**: dbd2c7a
**Tree**: clean
**Shell**: C:/Program Files/Git\bin\bash.exe -o pipefail
**Result**: 31 pass, 0 fail

| Check | Proof | Result |
| --- | --- | --- |
| C1 | `walk feito pelo dono na kofi (só ele escreve nessa base fora das migrations), com o worker rodando` | pass (Walked) |
| CONTEUDO-01 | `run unidade` | pass |
| CONTEUDO-02 | `run integracao` | pass |
| CONTEUDO-03 | `run unidade` | pass |
| CONTEUDO-04 | `run unidade` | pass |
| CONTEUDO-05 | `run unidade` | pass |
| CONTEUDO-06 | `run unidade` | pass |
| CONTEUDO-07 | `run unidade` | pass |
| CONTEUDO-08 | `run integracao` | pass |
| CONTEUDO-09 | `run unidade` | pass |
| CONTEUDO-10 | `run integracao` | pass |
| CONTEUDO-11 | `run integracao` | pass |
| CONTEUDO-12 | `run integracao` | pass |
| CONTEUDO-13 | `run unidade` | pass |
| CONTEUDO-14 | `run integracao` | pass |
| CONTEUDO-15 | `run unidade` | pass |
| CONTEUDO-16 | `run unidade` | pass |
| CONTEUDO-17 | `run unidade` | pass |
| CONTEUDO-18 | `run unidade` | pass |
| CONTEUDO-19 | `run unidade` | pass |
| CONTEUDO-20 | `run unidade` | pass |
| CONTEUDO-21 | `run unidade` | pass |
| CONTEUDO-22 | `run integracao` | pass |
| CONTEUDO-23 | `run unidade` | pass |
| CONTEUDO-24 | `run unidade` | pass |
| Build | `pnpm build` | pass |
| Build | `pnpm typecheck` | pass |
| Build | `pnpm lint` | pass |
| Build | `pnpm test` | pass |
| Build | `pnpm jscpd` | pass |
| Build | `pnpm knip` | pass |

## Output

`Run unidade` - exit 0

```
 ✓ |unidade| ferramentas/lint.test.ts > pnpm lint > CASCA-03 cor solta em .tsx de apps/web e packages/ui > CASCA-03 falha com valor-arbitrario.tsx em apps/web/app/exemplo.tsx, citando a linha 29ms
 ✓ |unidade| ferramentas/lint.test.ts > pnpm lint > CASCA-03 cor solta em .tsx de apps/web e packages/ui > CASCA-03 falha com cor-hexadecimal.tsx em packages/ui/src/componentes/exemplo.tsx, citando a linha 15ms
 ✓ |unidade| ferramentas/lint.test.ts > pnpm lint > CASCA-03 cor solta em .tsx de apps/web e packages/ui > CASCA-03 falha com cor-rgb.tsx em packages/ui/src/componentes/exemplo.tsx, citando a linha 8ms
 ✓ |unidade| ferramentas/lint.test.ts > pnpm lint > CASCA-03 cor solta em .tsx de apps/web e packages/ui > CASCA-03 falha com valor-arbitrario.tsx em packages/ui/src/componentes/exemplo.tsx, citando a linha 7ms
 ✓ |unidade| ferramentas/lint.test.ts > pnpm lint > CASCA-03 cor solta em .tsx de apps/web e packages/ui > CASCA-03 aceita tokens, variante data-[...]: , variável (--x) e âncora #conteudo em apps/web/app/exemplo.tsx 27ms
 ✓ |unidade| ferramentas/lint.test.ts > pnpm lint > CASCA-03 cor solta em .tsx de apps/web e packages/ui > CASCA-03 aceita tokens, variante data-[...]: , variável (--x) e âncora #conteudo em packages/ui/src/componentes/exemplo.tsx 9ms
 ✓ |unidade| ferramentas/lint.test.ts > pnpm lint > CASCA-03 cor solta em .tsx de apps/web e packages/ui > CASCA-03 pnpm lint imprime arquivo:linha do erro 44ms
 ✓ |unidade| ferramentas/lint.test.ts > pnpm lint > BASE-14 falha quando apps/web/app importa @kofi/core/cripto 17ms

 Test Files  64 passed (64)
      Tests  559 passed (559)
   Start at  22:10:12
   Duration  55.01s (import 56%, tests 31%, environment 12%, transform 1%)

Not implemented: navigation to another Document
```

`Run integracao` - exit 0

```

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-28T01:12:55.231Z WARN [Better Auth]: User not found

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-28T01:12:55.267Z WARN [Better Auth]: User not found

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-28T01:12:55.306Z WARN [Better Auth]: User not found

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-28T01:12:55.352Z WARN [Better Auth]: User not found

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-28T01:12:55.382Z WARN [Better Auth]: User not found
```
