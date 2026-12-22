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

## Quarantined (failed when applied - ignore)

A confirmed lesson that recurred alongside failure. Kept for the maintainer to review.

_none_
