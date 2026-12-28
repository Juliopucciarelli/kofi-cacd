# req-019a-importacao-apostilas proofs

**HEAD**: 6be0f52
**Tree**: clean
**Shell**: C:/Program Files/Git\bin\bash.exe -o pipefail
**Result**: 29 pass, 3 fail

| Check | Proof | Result |
| --- | --- | --- |
| C1 | `walk feito pelo dono na kofi (só ele escreve nessa base fora das migrations), com o worker rodando` | pass (Walked) |
| CONTEUDO-01 | `run integracao` | pass |
| CONTEUDO-02 | `run integracao` | pass |
| CONTEUDO-03 | `run integracao` | pass |
| CONTEUDO-04 | `run integracao` | pass |
| CONTEUDO-05 | `run integracao` | pass |
| CONTEUDO-06 | `run integracao` | pass |
| CONTEUDO-07 | `run integracao` | pass |
| CONTEUDO-08 | `run integracao` | pass |
| CONTEUDO-09 | `run integracao` | pass |
| CONTEUDO-10 | `run integracao` | pass |
| CONTEUDO-11 | `run integracao` | pass |
| CONTEUDO-12 | `run integracao` | pass |
| CONTEUDO-13 | `run integracao` | pass |
| CONTEUDO-14 | `run integracao` | pass |
| CONTEUDO-15 | `run integracao` | pass |
| CONTEUDO-16 | `run integracao` | pass |
| CONTEUDO-17 | `run integracao` | pass |
| CONTEUDO-18 | `run integracao` | pass |
| CONTEUDO-19 | `run integracao` | pass |
| CONTEUDO-20 | `run integracao` | pass |
| CONTEUDO-21 | `run unidade` | **fail** - its run is red |
| CONTEUDO-22 | `run integracao` | pass |
| CONTEUDO-23 | `run integracao` | pass |
| CONTEUDO-24 | `run unidade` | **fail** - its run is red |
| Run unidade | `pnpm exec vitest run --project unidade --reporter=verbose` | **fail** - exit 1 |
| Build | `pnpm build` | pass |
| Build | `pnpm typecheck` | pass |
| Build | `pnpm lint` | pass |
| Build | `pnpm test` | pass |
| Build | `pnpm jscpd` | pass |
| Build | `pnpm knip` | pass |

## Output

`Run unidade` - exit 1

```
Expected: "?concurso=c1"
Received: "?concurso=c1&q=dip"

 ❯ apps/web/app/admin/(painel)/conteudos/lista-apostilas.test.tsx:55:45
     53|
     54|     await userEvent.type(busca, '{Escape}');
     55|     await waitFor(() => expect(ultimaUrl()).toBe('?concurso=c1'));
       |                                             ^
     56|     // No adaptador de teste do nuqs o termo da URL oscila antes de as…
     57|     await waitFor(() => expect((busca as HTMLInputElement).value).toBe…
 ❯ runWithExpensiveErrorDiagnosticsDisabled node_modules/.pnpm/@testing-library+dom@10.4.2/node_modules/@testing-library/dom/dist/config.js:47:12
 ❯ checkCallback node_modules/.pnpm/@testing-library+dom@10.4.2/node_modules/@testing-library/dom/dist/wait-for.js:124:77
 ❯ Timeout.checkRealTimersCallback node_modules/.pnpm/@testing-library+dom@10.4.2/node_modules/@testing-library/dom/dist/wait-for.js:118:16

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
```

`Run integracao` - exit 0

```

stderr | apps/web/servidor/auth/auth.integration.test.ts > Better Auth > BASE-26 recusa o vínculo Google pedido pelo admin logado, e o login Google seguinte não entra na conta admin
2026-12-28T00:49:25.568Z ERROR [Better Auth]: Unable to link account - untrusted provider

stderr | apps/web/servidor/auth/auth.integration.test.ts > Better Auth > BASE-26 recusa o vínculo Google pedido pelo admin logado, e o login Google seguinte não entra na conta admin
2026-12-28T00:49:25.579Z ERROR [Better Auth]: account_not_linked

stderr | apps/web/servidor/auth/auth.integration.test.ts > Better Auth > BASE-29 sem as chaves do Google, o provedor google não existe
2026-12-28T00:49:25.742Z ERROR [Better Auth]: Provider not found. Make sure to add the provider in your auth config { provider: 'google' }

stderr | apps/web/app/admin/(acesso)/entrar/entrar.integration.test.tsx > login do Admin > ADMAUTH-03 e-mail inexistente, senha errada ou e-mail de aluno recebem a mesma resposta, sem sessão > ADMAUTH-03 senha errada
2026-12-28T00:49:49.602Z WARN [Better Auth]: Invalid password

stderr | apps/web/app/admin/(acesso)/entrar/entrar.integration.test.tsx > login do Admin > ADMAUTH-03 e-mail inexistente, senha errada ou e-mail de aluno recebem a mesma resposta, sem sessão > ADMAUTH-03 e-mail que não existe
2026-12-28T00:49:49.666Z WARN [Better Auth]: User not found
```
