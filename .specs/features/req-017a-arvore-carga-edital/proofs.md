# req-017a-arvore-carga-edital proofs

**HEAD**: cefd153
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
 ✓ |unidade| apps/web/app/layout.test.tsx > CASCA-49 o layout raiz põe o script do tema no <head>, antes do <body> 5ms
 ✓ |unidade| apps/web/app/layout.test.tsx > CASCA-43 o layout raiz declara o manifest e o apple-touch-icon de 180px para toda página 1ms
 ✓ |unidade| apps/web/navegacao/termos-proibidos.test.ts > termos proibidos > CASCA-34 a busca acha o termo como palavra inteira e ignora palavras que só o contêm 2ms
 ✓ |unidade| apps/web/navegacao/termos-proibidos.test.ts > termos proibidos > CASCA-34 nenhum texto do catálogo nem rótulo do menu traz "Alice", "Elora", "nós", "folhas", "Atlas" ou "Âncoras" 2ms
 ✓ |unidade| apps/web/app/pwa.test.ts > PWA > CASCA-42 o manifest traz nome, início, exibição, idioma, cores e os ícones 192, 512 e 512 maskable 2ms
 ✓ |unidade| apps/web/app/pwa.test.ts > PWA > CASCA-44 cada ícone do manifest e da página é um PNG do tamanho que declara 213ms
 ✓ |unidade| apps/web/app/pwa.test.ts > PWA > CASCA-44 um tamanho que nenhum ícone declara responde 404 0ms
 ✓ |unidade| apps/web/app/pwa.test.ts > PWA > CASCA-44 o proxy deixa passar o manifest e os ícones sem sessão, e continua conferindo as páginas 2ms

 Test Files  54 passed (54)
      Tests  426 passed (426)
   Start at  13:25:47
   Duration  64.45s (import 57%, environment 29%, tests 12%, transform 1%)

Not implemented: navigation to another Document
```

`Run integracao` - exit 0

```

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-24T16:28:51.477Z WARN [Better Auth]: User not found

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-24T16:28:51.525Z WARN [Better Auth]: User not found

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-24T16:28:51.565Z WARN [Better Auth]: User not found

stderr | apps/web/app/admin/(acesso)/entrar/entrar.integration.test.tsx > login do Admin > ADMAUTH-03 e-mail inexistente, senha errada ou e-mail de aluno recebem a mesma resposta, sem sessão > ADMAUTH-03 senha errada
2026-12-24T16:29:00.019Z WARN [Better Auth]: Invalid password

stderr | apps/web/app/admin/(acesso)/entrar/entrar.integration.test.tsx > login do Admin > ADMAUTH-03 e-mail inexistente, senha errada ou e-mail de aluno recebem a mesma resposta, sem sessão > ADMAUTH-03 e-mail que não existe
2026-12-24T16:29:00.096Z WARN [Better Auth]: User not found
```
