# LESSONS - auto-maintained by scripts/lessons.py

> Machine-owned. Do NOT hand-edit. Changes are overwritten on the next `lessons.py` write.
> Canonical state lives in `.specs/lessons.json`. Edit lessons only via the script.
> promote_threshold=2 distinct features · window_days=45 · quarantine_threshold=2

## Confirmed (load these at Plan/Checks)

Corroborated across multiple features. Safe to apply as guidance.

_none_

## Candidates (under observation - do NOT load as guidance yet)

Seen once or not yet corroborated. Tracked, not trusted.

### L-001 - When a must-never forbids a path, test every route the library exposes to reach that outcome, not only the default flow
- signal: `weak_test` · recurrence: 1 feature(s) · scope: `auth` · harmful: 0
- features: req-000a-fundacao
- evidence: apps/web/servidor/auth/auth.ts:66 (verification.md finding 1) (auth)
- last seen: 2026-12-22T14:05:31Z

### L-002 - Test a guarded counter with a parallel burst: a request that passed the pre-check before the guard tripped must also be refused and leave the counter unchanged
- signal: `weak_test` · recurrence: 1 feature(s) · scope: `auth, contadores concorrentes` · harmful: 0
- features: req-015-auth-admin
- evidence: packages/db/src/consultas/login-admin.ts:42 (ADMAUTH-05) (auth, contadores concorrentes)
- last seen: 2026-12-23T20:27:54Z

### L-003 - Toda validação de linha importada confere o limite do tipo da coluna no banco (smallint, integer, numeric(p,s)), não só o formato: um valor que a prévia aceita e o banco recusa derruba a gravação inteira.
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `packages/core validação de importação` · harmful: 0
- features: req-017a-arvore-carga-edital
- evidence: ARVORE-31 (verification.md achado 1) (packages/core validação de importação)
- last seen: 2026-12-24T15:22:21Z

### L-004 - Para guardar o conteúdo exato de um arquivo enviado no navegador, ler os bytes com TextDecoder('utf-8', { ignoreBOM: true }), porque File.text() remove o BOM; o teste de componente envia um arquivo com BOM e confere o corpo.
- signal: `spec_precision_gap` · recurrence: 1 feature(s) · scope: `front upload de arquivo` · harmful: 0
- features: req-017a-arvore-carga-edital
- evidence: ARVORE-29 (verification.md achado 2) (front upload de arquivo)
- last seen: 2026-12-24T15:22:22Z

## Quarantined (failed when applied - ignore)

A confirmed lesson that recurred alongside failure. Kept for the maintainer to review.

_none_
