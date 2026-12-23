# req-015-auth-admin proofs

**HEAD**: 856c4bc
**Tree**: clean
**Shell**: C:/Program Files/Git\bin\bash.exe -o pipefail
**Result**: 60 pass, 0 fail

| Check | Proof | Result |
| --- | --- | --- |
| ADMAUTH-01 | `run integracao` | pass |
| ADMAUTH-02 | `run unidade` | pass |
| ADMAUTH-03 | `run unidade` | pass |
| ADMAUTH-04 | `run integracao` | pass |
| ADMAUTH-05 | `run integracao` | pass |
| ADMAUTH-06 | `run integracao` | pass |
| ADMAUTH-07 | `run integracao` | pass |
| ADMAUTH-08 | `run integracao` | pass |
| ADMAUTH-09 | `run integracao` | pass |
| ADMAUTH-10 | `run unidade` | pass |
| ADMAUTH-11 | `run integracao` | pass |
| ADMAUTH-12 | `run integracao` | pass |
| ADMAUTH-13 | `run unidade` | pass |
| ADMAUTH-14 | `run unidade` | pass |
| ADMAUTH-15 | `run unidade` | pass |
| ADMAUTH-16 | `run integracao` | pass |
| ADMAUTH-17 | `run unidade` | pass |
| ADMAUTH-18 | `run integracao` | pass |
| ADMAUTH-19 | `run integracao` | pass |
| ADMAUTH-20 | `run unidade` | pass |
| ADMAUTH-21 | `run integracao` | pass |
| ADMAUTH-22 | `run unidade` | pass |
| ADMAUTH-23 | `run unidade` | pass |
| ADMAUTH-48 | `run unidade` | pass |
| ADMAUTH-49 | `run unidade` | pass |
| ADMAUTH-50 | `run unidade` | pass |
| ADMAUTH-24 | `run unidade` | pass |
| ADMAUTH-25 | `run integracao` | pass |
| ADMAUTH-26 | `run integracao` | pass |
| ADMAUTH-27 | `run unidade` | pass |
| ADMAUTH-28 | `run unidade` | pass |
| ADMAUTH-29 | `run unidade` | pass |
| ADMAUTH-30 | `run unidade` | pass |
| ADMAUTH-31 | `run unidade` | pass |
| ADMAUTH-32 | `run unidade` | pass |
| ADMAUTH-33 | `run unidade` | pass |
| ADMAUTH-34 | `run integracao` | pass |
| ADMAUTH-51 | `run unidade` | pass |
| ADMAUTH-52 | `run unidade` | pass |
| ADMAUTH-53 | `run unidade` | pass |
| ADMAUTH-35 | `run integracao` | pass |
| ADMAUTH-36 | `run integracao` | pass |
| ADMAUTH-37 | `run integracao` | pass |
| ADMAUTH-38 | `run integracao` | pass |
| ADMAUTH-39 | `run integracao` | pass |
| ADMAUTH-40 | `run unidade` | pass |
| ADMAUTH-41 | `run unidade` | pass |
| ADMAUTH-42 | `run unidade` | pass |
| ADMAUTH-54 | `run integracao` | pass |
| ADMAUTH-43 | `run unidade` | pass |
| ADMAUTH-44 | `run unidade` | pass |
| ADMAUTH-45 | `run integracao` | pass |
| ADMAUTH-47 | `run integracao` | pass |
| ADMAUTH-46 | `run unidade` | pass |
| Build | `pnpm build` | pass |
| Build | `pnpm typecheck` | pass |
| Build | `pnpm lint` | pass |
| Build | `pnpm test` | pass |
| Build | `pnpm jscpd` | pass |
| Build | `pnpm knip` | pass |

## Output

`Run unidade` - exit 0

```
 ✓ |unidade| apps/web/app/admin/(acesso)/redefinir-senha/formularios-redefinicao.test.tsx > senha nova pelo link > ADMAUTH-28 link que não vale mais mostra o aviso e tira o formulário 850ms
 ✓ |unidade| apps/web/navegacao/termos-proibidos.test.ts > termos proibidos > CASCA-34 a busca acha o termo como palavra inteira e ignora palavras que só o contêm 2ms
 ✓ |unidade| apps/web/navegacao/termos-proibidos.test.ts > termos proibidos > CASCA-34 nenhum texto do catálogo nem rótulo do menu traz "Alice", "Elora", "nós", "folhas", "Atlas" ou "Âncoras" 3ms
 ✓ |unidade| apps/web/app/layout.test.tsx > BASE-52 a página raiz sai com <html lang="pt-BR"> 8ms
 ✓ |unidade| apps/web/app/layout.test.tsx > CASCA-04 o layout raiz carrega Source Sans 3 e Source Serif 4 e aplica font-sans e text-texto sobre fundo no body 1ms
 ✓ |unidade| apps/web/app/layout.test.tsx > CASCA-49 o layout raiz põe o script do tema no <head>, antes do <body> 1ms
 ✓ |unidade| apps/web/app/layout.test.tsx > CASCA-43 o layout raiz declara o manifest e o apple-touch-icon de 180px para toda página 0ms
 ✓ |unidade| apps/web/app/admin/(acesso)/convite/[token]/formulario-aceitar-convite.test.tsx > formulário de aceite do convite > ADMAUTH-48 convite que deixou de valer no envio mostra a mensagem e tira o formulário 914ms

 Test Files  46 passed (46)
      Tests  320 passed (320)
   Start at  17:16:47
   Duration  28.01s (environment 52%, import 35%, tests 12%, transform 1%)

Not implemented: navigation to another Document
```

`Run integracao` - exit 0

```

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-23T20:18:56.487Z WARN [Better Auth]: User not found

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-23T20:18:56.543Z WARN [Better Auth]: User not found

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-23T20:18:56.597Z WARN [Better Auth]: User not found

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-23T20:18:56.660Z WARN [Better Auth]: User not found

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-23T20:18:56.701Z WARN [Better Auth]: User not found
```
