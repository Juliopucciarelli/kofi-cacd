# req-011a-modal-destravamento proofs

**HEAD**: a563f4e
**Tree**: clean
**Shell**: C:/Program Files/Git\bin\bash.exe -o pipefail
**Result**: 32 pass, 0 fail

| Check | Proof | Result |
| --- | --- | --- |
| CHECKOUT-01 | `run integracao` | pass |
| CHECKOUT-02 | `run integracao` | pass |
| CHECKOUT-03 | `run unidade` | pass |
| CHECKOUT-04 | `run integracao` | pass |
| CHECKOUT-05 | `run unidade` | pass |
| CHECKOUT-06 | `run integracao` | pass |
| CHECKOUT-07 | `run unidade` | pass |
| CHECKOUT-08 | `run unidade` | pass |
| CHECKOUT-09 | `run unidade` | pass |
| CHECKOUT-10 | `run unidade` | pass |
| CHECKOUT-11 | `run unidade` | pass |
| CHECKOUT-12 | `run unidade` | pass |
| CHECKOUT-13 | `run unidade` | pass |
| CHECKOUT-14 | `run integracao` | pass |
| CHECKOUT-15 | `run unidade` | pass |
| CHECKOUT-16 | `run unidade` | pass |
| CHECKOUT-17 | `run integracao` | pass |
| CHECKOUT-18 | `run integracao` | pass |
| CHECKOUT-19 | `run integracao` | pass |
| CHECKOUT-20 | `run unidade` | pass |
| CHECKOUT-21 | `run unidade` | pass |
| CHECKOUT-26 | `run integracao` | pass |
| CHECKOUT-22 | `run unidade` | pass |
| CHECKOUT-23 | `run unidade` | pass |
| CHECKOUT-24 | `run unidade` | pass |
| CHECKOUT-25 | `run integracao` | pass |
| Build | `pnpm build` | pass |
| Build | `pnpm typecheck` | pass |
| Build | `pnpm lint` | pass |
| Build | `pnpm test` | pass |
| Build | `pnpm jscpd` | pass |
| Build | `pnpm knip` | pass |

## Output

`Run unidade` - exit 0

```
 ✓ |unidade| apps/web/app/_publico/pagina-entrada.test.tsx > página de entrada / > AUTH-02 clicar no botão pede o login social do Google e deixa o botão carregando 29ms
 ✓ |unidade| apps/web/app/layout.test.tsx > BASE-52 a página raiz sai com <html lang="pt-BR"> 38ms
 ✓ |unidade| apps/web/app/layout.test.tsx > CASCA-04 o layout raiz carrega Source Sans 3 e Source Serif 4 e aplica font-sans e text-texto sobre fundo no body 6ms
 ✓ |unidade| apps/web/app/layout.test.tsx > CASCA-49 o layout raiz põe o script do tema no <head>, antes do <body> 4ms
 ✓ |unidade| apps/web/app/layout.test.tsx > CASCA-43 o layout raiz declara o manifest e o apple-touch-icon de 180px para toda página 1ms
 ✓ |unidade| apps/web/app/admin/(painel)/planos/tela-planos.test.tsx > TelaPlanos > PLANOS-01 mostra o concurso, os 2 Passaportes com o preço cheio gravado e o desconto do Pix 173ms
 ✓ |unidade| apps/web/navegacao/termos-proibidos.test.ts > termos proibidos > CASCA-34 a busca acha o termo como palavra inteira e ignora palavras que só o contêm 5ms
 ✓ |unidade| apps/web/navegacao/termos-proibidos.test.ts > termos proibidos > CASCA-34 nenhum texto do catálogo nem rótulo do menu traz "Alice", "Elora", "nós", "folhas", "Atlas" ou "Âncoras" 5ms

 Test Files  80 passed (80)
      Tests  644 passed (644)
   Start at  10:55:28
   Duration  38.43s (import 66%, tests 20%, environment 14%, transform 1%)

Not implemented: navigation to another Document
```

`Run integracao` - exit 0

```

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-29T13:59:31.183Z WARN [Better Auth]: User not found

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-29T13:59:31.247Z WARN [Better Auth]: User not found

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-29T13:59:31.313Z WARN [Better Auth]: User not found

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-29T13:59:31.385Z WARN [Better Auth]: User not found

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-29T13:59:31.450Z WARN [Better Auth]: User not found
```
