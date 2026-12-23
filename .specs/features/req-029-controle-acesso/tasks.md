# req-029-controle-acesso Tasks

**Approved**: 2026-12-23 - user: "Aprovo, pode seguir direto nas seis Slices sem pedir permissão. Vou ficar ausente aqui e não vou conseguir permitir algo." (commits: "Pode fazer os commits locais")
**Slice gate**: `pnpm exec vitest run --reporter=verbose <arquivos de teste da slice>`
**Run unidade**: `pnpm exec vitest run --project unidade --reporter=verbose`
**Run integracao**: `pnpm exec vitest run --project integracao --reporter=verbose`
**Build**: `pnpm build; pnpm typecheck; pnpm lint; pnpm test; pnpm jscpd; pnpm knip`

Antes da S1, fora de slice: commit `docs(specs)` com spec, design, review e AD-010. Os testes de integração rodam no `kofi_test`; a base `kofi` não recebe a migration desta feature sem pedido explícito do dono.

## Slices

- [x] **S1** Apostila de ponta a ponta: Passaporte libera, Free conta até 8 e a 9ª volta 403 com motivo, ponto e evento - ACESSO-01, ACESSO-03, ACESSO-19, ACESSO-20, ACESSO-38..40
  Where: `packages/core/src/{erros.ts,constantes.ts,acesso/}`, `packages/contracts/src/{erros.ts,eventos.ts}`, `packages/db/src/consultas/{acesso.ts,eventos.ts}`, `apps/web/servidor/acesso/{garantir-acesso.ts,recursos.ts}`, `apps/web/servidor/eventos/registrar-evento.ts`, `apps/web/servidor/rotas/rota.ts`, `packages/ui/src/mensagens/catalogo.ts`
  Gate also runs: `packages/core/src/erros.test.ts`, `apps/web/servidor/rotas/rota.integration.test.ts`, `packages/ui/src/mensagens/mensagem-do-erro.test.ts`
- [x] **S2** Matriz dos Passaportes e dos avulsos - ACESSO-02, ACESSO-04..14, ACESSO-16, ACESSO-18
  Where: `packages/core/src/acesso/pode-acessar.ts` e o teste
- [x] **S3** Licenças que não valem e compra unitária de simulado - ACESSO-15, ACESSO-17, ACESSO-41
  Where: `packages/db/src/consultas/acesso.ts` (`listarLicencasAtivas` com `simulados_avulsos_comprados`, `pagamentos`, `simulados`)
- [x] **S4** As demais cotas e a concorrência - ACESSO-21..28, ACESSO-34..37
  Where: `packages/core/src/acesso/`, `packages/contracts/src/configuracoes.ts` e `packages/db/src/seed/dados.ts` (`free_baralhos`), `apps/web/servidor/acesso/`
- [x] **S5** Lote com parte trancada - ACESSO-42
  Where: `apps/web/servidor/acesso/garantir-acesso.ts` (`garantirAcessoLote`; `garantirAcesso` vira o lote de um item)
- [x] **S6** Cotas de IA com reserva - ACESSO-29..33
  Where: migration `2_reserva_cota_free` (`consumo_free.reservado_ate`), `packages/db/prisma/schema.prisma`, `packages/db/src/consultas/acesso.ts`, `apps/web/servidor/acesso/` (`reservarCota`, `Reserva`)

## Handoff

**Settled mid-build:** none
**Dispatched:** Verifier (validate.md), 2026-12-23, sobre o HEAD do commit que traz esta linha, depois do `check_proofs.py`; sem screens sub-agent (nenhum critério cita captura)
**Walked:** none
