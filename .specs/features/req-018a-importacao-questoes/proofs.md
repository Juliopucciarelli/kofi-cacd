# req-018a-importacao-questoes proofs

**HEAD**: d795d8d
**Tree**: clean
**Shell**: C:/Program Files/Git\bin\bash.exe -o pipefail
**Result**: 40 pass, 0 fail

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
| IMPQ-32 | `run unidade` | pass |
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
 ✓ |unidade| ferramentas/lint.test.ts > pnpm lint > CASCA-03 cor solta em .tsx de apps/web e packages/ui > CASCA-03 pnpm lint imprime arquivo:linha do erro 54ms
 ✓ |unidade| ferramentas/lint.test.ts > pnpm lint > BASE-14 falha quando apps/web/app importa @kofi/core/cripto 8ms
 ✓ |unidade| apps/web/navegacao/termos-proibidos.test.ts > termos proibidos > CASCA-34 a busca acha o termo como palavra inteira e ignora palavras que só o contêm 4ms
 ✓ |unidade| apps/web/navegacao/termos-proibidos.test.ts > termos proibidos > CASCA-34 nenhum texto do catálogo nem rótulo do menu traz "Alice", "Elora", "nós", "folhas", "Atlas" ou "Âncoras" 4ms
 ✓ |unidade| apps/web/app/layout.test.tsx > BASE-52 a página raiz sai com <html lang="pt-BR"> 25ms
 ✓ |unidade| apps/web/app/layout.test.tsx > CASCA-04 o layout raiz carrega Source Sans 3 e Source Serif 4 e aplica font-sans e text-texto sobre fundo no body 4ms
 ✓ |unidade| apps/web/app/layout.test.tsx > CASCA-49 o layout raiz põe o script do tema no <head>, antes do <body> 3ms
 ✓ |unidade| apps/web/app/layout.test.tsx > CASCA-43 o layout raiz declara o manifest e o apple-touch-icon de 180px para toda página 1ms

 Test Files  57 passed (57)
      Tests  514 passed (514)
   Start at  00:02:30
   Duration  70.60s (import 59%, environment 28%, tests 12%, transform 1%)

Not implemented: navigation to another Document
```

`Run integracao` - exit 0

```

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-27T03:06:54.777Z WARN [Better Auth]: User not found

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-27T03:06:54.812Z WARN [Better Auth]: User not found

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-27T03:06:54.849Z WARN [Better Auth]: User not found

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-27T03:06:54.887Z WARN [Better Auth]: User not found

stderr | apps/web/servidor/auth/limite-login.integration.test.ts > BASE-30 a 11ª tentativa de login do mesmo IP em 1 minuto recebe 429, contando em duas instâncias do web
2026-12-27T03:06:54.916Z WARN [Better Auth]: User not found
```
