# req-019d-admin-importacao-modal-e-filtros proofs

**HEAD**: dfcc015
**Tree**: clean
**Shell**: C:/Program Files/Git\bin\bash.exe -o pipefail
**Result**: 24 pass, 0 fail

| Check | Proof | Result |
| --- | --- | --- |
| ADMIMP-01 | `run unidade` | pass |
| ADMIMP-02 | `run unidade` | pass |
| ADMIMP-03 | `run unidade` | pass |
| ADMIMP-04 | `run unidade` | pass |
| ADMIMP-05 | `run unidade` | pass |
| ADMIMP-06 | `run unidade` | pass |
| ADMIMP-17 | `run unidade` | pass |
| ADMIMP-18 | `run unidade` | pass |
| ADMIMP-07 | `run unidade` | pass |
| ADMIMP-08 | `run unidade` | pass |
| ADMIMP-09 | `run unidade` | pass |
| ADMIMP-10 | `run unidade` | pass |
| ADMIMP-11 | `run unidade` | pass |
| ADMIMP-12 | `run unidade` | pass |
| ADMIMP-13 | `run unidade` | pass |
| ADMIMP-14 | `run integracao` | pass |
| ADMIMP-15 | `run unidade` | pass |
| ADMIMP-16 | `run unidade` | pass |
| Build | `pnpm build` | pass |
| Build | `pnpm typecheck` | pass |
| Build | `pnpm lint` | pass |
| Build | `pnpm test` | pass |
| Build | `pnpm jscpd` | pass |
| Build | `pnpm knip` | pass |

## Output

`Run unidade` - exit 0

```
 ✓ |unidade| apps/web/app/layout.test.tsx > BASE-52 a página raiz sai com <html lang="pt-BR"> 19ms
 ✓ |unidade| apps/web/app/layout.test.tsx > CASCA-04 o layout raiz carrega Source Sans 3 e Source Serif 4 e aplica font-sans e text-texto sobre fundo no body 3ms
 ✓ |unidade| apps/web/app/layout.test.tsx > CASCA-49 o layout raiz põe o script do tema no <head>, antes do <body> 2ms
 ✓ |unidade| apps/web/app/layout.test.tsx > CASCA-43 o layout raiz declara o manifest e o apple-touch-icon de 180px para toda página 0ms
 ✓ |unidade| apps/web/app/pwa.test.ts > PWA > CASCA-42 o manifest traz nome, início, exibição, idioma, cores e os ícones 192, 512 e 512 maskable 2ms
 ✓ |unidade| apps/web/app/pwa.test.ts > PWA > CASCA-44 cada ícone do manifest e da página é um PNG do tamanho que declara 140ms
 ✓ |unidade| apps/web/app/pwa.test.ts > PWA > CASCA-44 um tamanho que nenhum ícone declara responde 404 0ms
 ✓ |unidade| apps/web/app/pwa.test.ts > PWA > CASCA-44 o proxy deixa passar o manifest e os ícones sem sessão, e continua conferindo as páginas 2ms

 Test Files  69 passed (69)
      Tests  582 passed (582)
   Start at  23:24:57
   Duration  40.87s (import 63%, tests 23%, environment 12%, transform 2%)

Not implemented: navigation to another Document
```

`Run integracao` - exit 0

```

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-28T02:28:04.296Z WARN [Better Auth]: User not found

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-28T02:28:04.350Z WARN [Better Auth]: User not found

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-28T02:28:04.408Z WARN [Better Auth]: User not found

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-28T02:28:04.458Z WARN [Better Auth]: User not found

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-28T02:28:04.491Z WARN [Better Auth]: User not found
```
