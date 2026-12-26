# req-018a-importacao-questoes proofs

**HEAD**: 681130c
**Tree**: clean
**Shell**: C:/Program Files/Git\bin\bash.exe -o pipefail
**Result**: 39 pass, 0 fail

| Check | Proof | Result |
| --- | --- | --- |
| C1 | `walk feito pelo dono na kofi (só ele escreve nessa base fora das migrations), com o worker rodando` | pass (Walked) |
| C2 | `walk feito pelo dono: lê o relatório gerado pelo script de conversão fora do repositório antes da C1` | pass (Walked) |
| IMPQ-01 | `run integracao` | pass |
| IMPQ-02 | `run unidade` | pass |
| IMPQ-03 | `run integracao` | pass |
| IMPQ-04 | `run integracao` | pass |
| IMPQ-05 | `run integracao` | pass |
| IMPQ-06 | `run unidade` | pass |
| IMPQ-07 | `run integracao` | pass |
| IMPQ-08 | `run integracao` | pass |
| IMPQ-09 | `run integracao` | pass |
| IMPQ-10 | `run integracao` | pass |
| IMPQ-11 | `run integracao` | pass |
| IMPQ-12 | `run unidade` | pass |
| IMPQ-13 | `run unidade` | pass |
| IMPQ-14 | `run unidade` | pass |
| IMPQ-15 | `run unidade` | pass |
| IMPQ-16 | `run integracao` | pass |
| IMPQ-17 | `run unidade` | pass |
| IMPQ-18 | `run unidade` | pass |
| IMPQ-19 | `run integracao` | pass |
| IMPQ-20 | `run integracao` | pass |
| IMPQ-21 | `run integracao` | pass |
| IMPQ-25 | `run unidade` | pass |
| IMPQ-27 | `run integracao` | pass |
| IMPQ-28 | `run unidade` | pass |
| IMPQ-29 | `run unidade` | pass |
| IMPQ-30 | `run integracao` | pass |
| IMPQ-31 | `run integracao` | pass |
| IMPQ-22 | `run integracao` | pass |
| IMPQ-23 | `run unidade` | pass |
| IMPQ-24 | `run unidade` | pass |
| IMPQ-26 | `run unidade` | pass |
| Build | `pnpm build` | pass |
| Build | `pnpm typecheck` | pass |
| Build | `pnpm lint` | pass |
| Build | `pnpm test` | pass |
| Build | `pnpm jscpd` | pass |
| Build | `pnpm knip` | pass |

## Output

`Run unidade` - exit 0

```
 ✓ |unidade| apps/web/app/layout.test.tsx > CASCA-49 o layout raiz põe o script do tema no <head>, antes do <body> 2ms
 ✓ |unidade| apps/web/app/layout.test.tsx > CASCA-43 o layout raiz declara o manifest e o apple-touch-icon de 180px para toda página 0ms
 ✓ |unidade| apps/web/navegacao/termos-proibidos.test.ts > termos proibidos > CASCA-34 a busca acha o termo como palavra inteira e ignora palavras que só o contêm 2ms
 ✓ |unidade| apps/web/navegacao/termos-proibidos.test.ts > termos proibidos > CASCA-34 nenhum texto do catálogo nem rótulo do menu traz "Alice", "Elora", "nós", "folhas", "Atlas" ou "Âncoras" 2ms
 ✓ |unidade| apps/web/app/pwa.test.ts > PWA > CASCA-42 o manifest traz nome, início, exibição, idioma, cores e os ícones 192, 512 e 512 maskable 4ms
 ✓ |unidade| apps/web/app/pwa.test.ts > PWA > CASCA-44 cada ícone do manifest e da página é um PNG do tamanho que declara 258ms
 ✓ |unidade| apps/web/app/pwa.test.ts > PWA > CASCA-44 um tamanho que nenhum ícone declara responde 404 1ms
 ✓ |unidade| apps/web/app/pwa.test.ts > PWA > CASCA-44 o proxy deixa passar o manifest e os ícones sem sessão, e continua conferindo as páginas 4ms

 Test Files  57 passed (57)
      Tests  511 passed (511)
   Start at  00:26:06
   Duration  58.36s (import 62%, environment 26%, tests 11%, transform 1%)

Not implemented: navigation to another Document
```

`Run integracao` - exit 0

```

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-26T03:29:02.747Z WARN [Better Auth]: User not found

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-26T03:29:02.782Z WARN [Better Auth]: User not found

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-26T03:29:02.818Z WARN [Better Auth]: User not found

stderr | apps/web/app/admin/(acesso)/entrar/entrar.integration.test.tsx > login do Admin > ADMAUTH-03 e-mail inexistente, senha errada ou e-mail de aluno recebem a mesma resposta, sem sessão > ADMAUTH-03 senha errada
2026-12-26T03:29:10.617Z WARN [Better Auth]: Invalid password

stderr | apps/web/app/admin/(acesso)/entrar/entrar.integration.test.tsx > login do Admin > ADMAUTH-03 e-mail inexistente, senha errada ou e-mail de aluno recebem a mesma resposta, sem sessão > ADMAUTH-03 e-mail que não existe
2026-12-26T03:29:10.655Z WARN [Better Auth]: User not found
```
