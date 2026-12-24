# req-001-login-google-lgpd verification

verified_sha: 6da74f10ba8597bf61d82ab285975a4220bacdc9
**Verdict**: PASS
**Proofs**: `proofs.md` at 6da74f1
**Verifier**: independent sub-agent (author != verifier)

## Findings

None - sondas no `kofi_test` com o Google simulado: P1 `/api/auth/get-session` com a sessão revogada pelo limite; P2 duas chamadas `/api/v1` em paralelo do aparelho derrubado; P3 e-mail de admin em maiúsculas num `sub` novo (302 `/?error=account_not_linked`, 0 contas, 0 sessões); P4 duas sessões antigas + 3 logins em paralelo (as 2 mais recentes válidas, as 3 outras revogadas, inclusive as 2 antigas); P5 aluno desativado volta com `conta_desativada` e não ganha sessão nova.

## Notes

- P1: com a sessão marcada `revogada_por_limite`, `GET /api/auth/get-session` responde 200 com a sessão (e `revogadaPorLimite: true`). AUTH-14 diz "em `/api`, 401"; o design libera `/get-session` de propósito (o `lerSessao` do servidor passa pelo mesmo caminho) e nenhum código do cliente chama essa rota. Todas as rotas do produto (`/api/v1`, páginas) e as demais do Better Auth recusam. Não é recusa de produto quebrada; fica registrado.
- P2: o motivo é entregue uma vez só, porque `lerSessao` apaga a sessão na primeira leitura. Duas chamadas em paralelo do aparelho derrubado receberam `401 sessao_outro_dispositivo` e `401 nao_autenticado`; o `apiCliente` navega para `/?motivo=sessao_outro_dispositivo` numa e para `/` na outra, e a navegação que chegar por último decide se o aviso aparece. O mesmo vale para um prefetch de `<Link>` que passe pelo proxy antes da navegação real. A sessão é sempre recusada; só o aviso pode se perder (mensagem, portanto nota).
- P5: no login recusado de um aluno desativado, `overrideUserInfoOnSignIn` já gravou o nome novo vindo do Google antes de a sessão ser negada. A spec não proíbe; sem efeito de acesso.
- AUTH-05: se um login seguinte vier sem `picture`, o Better Auth manda `image: undefined` e a foto antiga fica. "Atualizar com os valores do Google" não cobre a ausência; comportamento aceitável.
- Falha de banco dentro do `overrideUserInfoOnSignIn` (update do usuário) ou do `apagarSessao` do caminho de falha do limite não passa por `comoErroDeLogin` e vira 500 no callback. AUTH-09 trata de erros do Google, então isso não viola nenhum critério.
- O `session.create.after` roda depois do commit (`queueAfterTransactionHook`, `@better-auth/core/dist/context/transaction.mjs`), e o `FOR UPDATE` na linha do aluno põe os limitadores em fila. Por isso o último a rodar enxerga todas as sessões gravadas, e AUTH-15 vale além do caso testado (P4).
