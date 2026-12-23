# req-000b-casca-e-design-system proofs

**HEAD**: 04fd382
**Tree**: clean
**Shell**: C:/Program Files/Git\bin\bash.exe -o pipefail
**Result**: 60 pass, 0 fail

| Check | Proof | Result |
| --- | --- | --- |
| C1 | `walk pnpm --filter web dev, /inicio com sessão de aluno, janela a 1440x900 e a 360x780` | pass (Walked) |
| C2 | `walk pnpm --filter web dev, /admin com sessão de admin, janela a 1440x900 e a 1024x768` | pass (Walked) |
| C3 | `walk pnpm --filter web build && pnpm --filter web start, Chrome em http://localhost:3000/inicio, ícone de inst` | pass (Walked) |
| C4 | `walk pnpm --filter web dev, /inicio com sessão de aluno, sistema operacional no escuro, janela a 1440x900 e a ` | pass (Walked) |
| CASCA-01 | `run unidade` | pass |
| CASCA-02 | `run unidade` | pass |
| CASCA-03 | `run unidade` | pass |
| CASCA-04 | `run unidade` | pass |
| CASCA-05 | `run integracao` | pass |
| CASCA-06 | `run unidade` | pass |
| CASCA-07 | `run unidade` | pass |
| CASCA-08 | `run unidade` | pass |
| CASCA-09 | `run unidade` | pass |
| CASCA-10 | `run unidade` | pass |
| CASCA-11 | `run unidade` | pass |
| CASCA-12 | `run unidade` | pass |
| CASCA-13 | `run unidade` | pass |
| CASCA-14 | `run unidade` | pass |
| CASCA-15 | `run unidade` | pass |
| CASCA-16 | `run unidade` | pass |
| CASCA-17 | `run unidade` | pass |
| CASCA-18 | `run integracao` | pass |
| CASCA-19 | `run integracao` | pass |
| CASCA-20 | `run integracao` | pass |
| CASCA-21 | `run integracao` | pass |
| CASCA-22 | `run integracao` | pass |
| CASCA-23 | `run unidade` | pass |
| CASCA-24 | `run unidade` | pass |
| CASCA-25 | `run unidade` | pass |
| CASCA-26 | `run unidade` | pass |
| CASCA-27 | `run unidade` | pass |
| CASCA-28 | `run unidade` | pass |
| CASCA-29 | `run unidade` | pass |
| CASCA-30 | `run unidade` | pass |
| CASCA-31 | `run unidade` | pass |
| CASCA-32 | `run unidade` | pass |
| CASCA-33 | `run unidade` | pass |
| CASCA-34 | `run unidade` | pass |
| CASCA-35 | `run unidade` | pass |
| CASCA-36 | `run unidade` | pass |
| CASCA-37 | `run unidade` | pass |
| CASCA-38 | `run unidade` | pass |
| CASCA-39 | `run unidade` | pass |
| CASCA-40 | `run unidade` | pass |
| CASCA-41 | `run unidade` | pass |
| CASCA-45 | `run unidade` | pass |
| CASCA-42 | `run unidade` | pass |
| CASCA-43 | `run unidade` | pass |
| CASCA-44 | `run unidade` | pass |
| CASCA-46 | `run unidade` | pass |
| CASCA-47 | `run unidade` | pass |
| CASCA-48 | `run unidade` | pass |
| CASCA-49 | `run unidade` | pass |
| CASCA-50 | `run unidade` | pass |
| Build | `pnpm build` | pass |
| Build | `pnpm typecheck` | pass |
| Build | `pnpm lint` | pass |
| Build | `pnpm test` | pass |
| Build | `pnpm jscpd` | pass |
| Build | `pnpm knip` | pass |

## Output

`Run unidade` - exit 0

```
 ✓ |unidade| apps/web/app/_publico/aviso-do-motivo.test.tsx > motivo em / > CASCA-45 motivo fora do catálogo (constructor) não mostra Aviso nem o valor 3ms
 ✓ |unidade| apps/web/app/_publico/aviso-do-motivo.test.tsx > motivo em / > CASCA-45 sem motivo não mostra Aviso 1ms
 ✓ |unidade| apps/web/app/layout.test.tsx > BASE-52 a página raiz sai com <html lang="pt-BR"> 8ms
 ✓ |unidade| apps/web/app/layout.test.tsx > CASCA-04 o layout raiz carrega Source Sans 3 e Source Serif 4 e aplica font-sans e text-texto sobre fundo no body 1ms
 ✓ |unidade| apps/web/app/layout.test.tsx > CASCA-49 o layout raiz põe o script do tema no <head>, antes do <body> 1ms
 ✓ |unidade| apps/web/app/layout.test.tsx > CASCA-43 o layout raiz declara o manifest e o apple-touch-icon de 180px para toda página 0ms
 ✓ |unidade| apps/web/navegacao/termos-proibidos.test.ts > termos proibidos > CASCA-34 a busca acha o termo como palavra inteira e ignora palavras que só o contêm 2ms
 ✓ |unidade| apps/web/navegacao/termos-proibidos.test.ts > termos proibidos > CASCA-34 nenhum texto do catálogo nem rótulo do menu traz "Alice", "Elora", "nós", "folhas", "Atlas" ou "Âncoras" 2ms

 Test Files  36 passed (36)
      Tests  216 passed (216)
   Start at  21:18:10
   Duration  8.10s (import 50%, tests 31%, environment 17%, transform 1%)

Not implemented: navigation to another Document
```

`Run integracao` - exit 0

```

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-23T00:19:05.192Z WARN [Better Auth]: Invalid password

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-23T00:19:05.221Z WARN [Better Auth]: Invalid password

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-23T00:19:05.252Z WARN [Better Auth]: Invalid password

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-23T00:19:05.281Z WARN [Better Auth]: Invalid password

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-23T00:19:05.313Z WARN [Better Auth]: Invalid password
```
