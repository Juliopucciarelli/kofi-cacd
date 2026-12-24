# req-001-login-google-lgpd proofs

**HEAD**: 8d1a09c
**Tree**: clean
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
 ✓ |unidade| apps/web/app/_publico/pagina-entrada.test.tsx > página de entrada / > AUTH-01 mostra o título, o texto, o botão do Google e, abaixo dele, o aviso legal com os links de Termos e Privacidade 138ms
 ✓ |unidade| apps/web/app/_publico/pagina-entrada.test.tsx > página de entrada / > AUTH-02 clicar no botão pede o login social do Google e deixa o botão carregando 18ms
 ✓ |unidade| apps/web/app/layout.test.tsx > BASE-52 a página raiz sai com <html lang="pt-BR"> 30ms
 ✓ |unidade| apps/web/app/layout.test.tsx > CASCA-04 o layout raiz carrega Source Sans 3 e Source Serif 4 e aplica font-sans e text-texto sobre fundo no body 5ms
 ✓ |unidade| apps/web/app/layout.test.tsx > CASCA-49 o layout raiz põe o script do tema no <head>, antes do <body> 4ms
 ✓ |unidade| apps/web/app/layout.test.tsx > CASCA-43 o layout raiz declara o manifest e o apple-touch-icon de 180px para toda página 1ms
 ✓ |unidade| apps/web/navegacao/termos-proibidos.test.ts > termos proibidos > CASCA-34 a busca acha o termo como palavra inteira e ignora palavras que só o contêm 6ms
 ✓ |unidade| apps/web/navegacao/termos-proibidos.test.ts > termos proibidos > CASCA-34 nenhum texto do catálogo nem rótulo do menu traz "Alice", "Elora", "nós", "folhas", "Atlas" ou "Âncoras" 5ms

 Test Files  49 passed (49)
      Tests  374 passed (374)
   Start at  08:45:27
   Duration  60.23s (import 61%, environment 26%, tests 11%, transform 1%)

Not implemented: navigation to another Document
```

`Run integracao` - exit 0

```

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-24T11:48:28.043Z WARN [Better Auth]: User not found

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-24T11:48:28.086Z WARN [Better Auth]: User not found

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-24T11:48:28.128Z WARN [Better Auth]: User not found

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-24T11:48:28.163Z WARN [Better Auth]: User not found

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-24T11:48:28.195Z WARN [Better Auth]: User not found
```
