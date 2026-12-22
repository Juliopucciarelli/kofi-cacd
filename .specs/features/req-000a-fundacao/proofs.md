# req-000a-fundacao proofs

**HEAD**: 07c1b73
**Tree**: clean
**Shell**: C:/Program Files/Git\bin\bash.exe -o pipefail
**Result**: 60 pass, 0 fail

| Check | Proof | Result |
| --- | --- | --- |
| BASE-01 | `run build` | pass |
| BASE-02 | `run unidade` | pass |
| BASE-03 | `run unidade` | pass |
| BASE-04 | `run unidade` | pass |
| BASE-05 | `run unidade` | pass |
| BASE-06 | `run unidade` | pass |
| BASE-07 | `run duplicacao` | pass |
| BASE-08 | `run unidade` | pass |
| BASE-09 | `run unidade` | pass |
| BASE-10 | `run unidade` | pass |
| BASE-11 | `run integracao` | pass |
| BASE-12 | `run integracao` | pass |
| BASE-13 | `run integracao` | pass |
| BASE-14 | `run unidade` | pass |
| BASE-15 | `run unidade` | pass |
| BASE-16 | `run unidade` | pass |
| BASE-17 | `run integracao` | pass |
| BASE-18 | `run integracao` | pass |
| BASE-19 | `run integracao` | pass |
| BASE-20 | `run integracao` | pass |
| BASE-21 | `run integracao` | pass |
| BASE-22 | `run integracao` | pass |
| BASE-23 | `run integracao` | pass |
| BASE-24 | `run integracao` | pass |
| BASE-25 | `run integracao` | pass |
| BASE-26 | `run integracao` | pass |
| BASE-27 | `run integracao` | pass |
| BASE-28 | `run integracao` | pass |
| BASE-29 | `run integracao` | pass |
| BASE-30 | `run integracao` | pass |
| BASE-31 | `run integracao` | pass |
| BASE-32 | `run integracao` | pass |
| BASE-33 | `run integracao` | pass |
| BASE-34 | `run integracao` | pass |
| BASE-35 | `run integracao` | pass |
| BASE-36 | `run integracao` | pass |
| BASE-37 | `run unidade` | pass |
| BASE-38 | `run integracao` | pass |
| BASE-39 | `run integracao` | pass |
| BASE-40 | `run unidade` | pass |
| BASE-41 | `run unidade` | pass |
| BASE-42 | `run unidade` | pass |
| BASE-43 | `run integracao` | pass |
| BASE-44 | `run unidade` | pass |
| BASE-45 | `run integracao` | pass |
| BASE-46 | `run integracao` | pass |
| BASE-47 | `run integracao` | pass |
| BASE-48 | `run integracao` | pass |
| BASE-49 | `run integracao` | pass |
| BASE-50 | `run integracao` | pass |
| BASE-51 | `run integracao` | pass |
| BASE-52 | `run unidade` | pass |
| BASE-53 | `run unidade` | pass |
| BASE-54 | `run integracao` | pass |
| Build | `pnpm build` | pass |
| Build | `pnpm typecheck` | pass |
| Build | `pnpm lint` | pass |
| Build | `pnpm test` | pass |
| Build | `pnpm jscpd` | pass |
| Build | `pnpm knip` | pass |

## Output

`Run unidade` - exit 0

```
 ✓ |unidade| ferramentas/lint.test.ts > pnpm lint > BASE-02 falha quando packages/core importa core-importa-db.ts, citando o arquivo 3826ms
 ✓ |unidade| ferramentas/lint.test.ts > pnpm lint > BASE-02 falha quando packages/core importa core-importa-react.ts, citando o arquivo 8ms
 ✓ |unidade| ferramentas/lint.test.ts > pnpm lint > BASE-02 aceita packages/core importando só node: 22ms
 ✓ |unidade| ferramentas/lint.test.ts > pnpm lint > BASE-02 deixa apps/web importar @kofi/db 11ms
 ✓ |unidade| ferramentas/lint.test.ts > pnpm lint > BASE-04 falha com o tipo any em packages/core/src/exemplo.ts, citando a linha 13ms
 ✓ |unidade| ferramentas/lint.test.ts > pnpm lint > BASE-04 falha com o tipo any em apps/web/servidor/exemplo.ts, citando a linha 7ms
 ✓ |unidade| ferramentas/lint.test.ts > pnpm lint > BASE-04 falha com o tipo any em apps/worker/src/exemplo.ts, citando a linha 9ms
 ✓ |unidade| ferramentas/lint.test.ts > pnpm lint > BASE-14 falha quando dados_fiscais_usuario é acessado fora de consultas/usuarios.ts 8ms
 ✓ |unidade| ferramentas/lint.test.ts > pnpm lint > BASE-14 deixa consultas/usuarios.ts acessar dados_fiscais_usuario 15ms
 ✓ |unidade| ferramentas/lint.test.ts > pnpm lint > BASE-14 falha quando apps/web/app importa @kofi/core/cripto 19ms

 Test Files  18 passed (18)
      Tests  97 passed (97)
   Start at  12:27:44
   Duration  4.93s (tests 69%, import 27%, transform 2%, worker 2%)
```

`Run integracao` - exit 0

```

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-22T15:28:28.476Z WARN [Better Auth]: Invalid password

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-22T15:28:28.533Z WARN [Better Auth]: Invalid password

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-22T15:28:28.593Z WARN [Better Auth]: Invalid password

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-22T15:28:28.663Z WARN [Better Auth]: Invalid password

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-22T15:28:28.726Z WARN [Better Auth]: Invalid password
```

`Run build` - exit 0

```
├ ○ /_not-found
├ ƒ /api/auth/[...all]
└ ƒ /api/saude


○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand

BASE-01 pnpm build terminou com código 0
$ pnpm --filter @kofi/db generate && tsc -b && pnpm --filter web build
$ prisma generate
Loaded Prisma config from prisma.config.ts.

Prisma schema loaded from prisma\schema.prisma.
$ next build
```

`Run duplicacao` - exit 0

```
├────────────┼────────────────┼─────────────┼──────────────┼──────────────┼──────────────────┼───────────────────┤
│ javascript │ 1              │ 46          │ 313          │ 0            │ 0 (0.00%)        │ 0 (0.00%)         │
├────────────┼────────────────┼─────────────┼──────────────┼──────────────┼──────────────────┼───────────────────┤
│ tsx        │ 2              │ 27          │ 149          │ 0            │ 0 (0.00%)        │ 0 (0.00%)         │
├────────────┼────────────────┼─────────────┼──────────────┼──────────────┼──────────────────┼───────────────────┤
│ typescript │ 75             │ 3076        │ 25532        │ 0            │ 0 (0.00%)        │ 0 (0.00%)         │
├────────────┼────────────────┼─────────────┼──────────────┼──────────────┼──────────────────┼───────────────────┤
│ Total:     │ 78             │ 3149        │ 25994        │ 0            │ 0 (0.00%)        │ 0 (0.00%)         │
└────────────┴────────────────┴─────────────┴──────────────┴──────────────┴──────────────────┴───────────────────┘
Found 0 clones.
time: 63.784ms
BASE-07 jscpd e knip sem itens na linha de base
$ jscpd
Using config from .jscpd.json
$ knip
```
