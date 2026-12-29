# req-011a-modal-destravamento Tasks

**Approved**: 2026-12-29 - user: "Aprovo a spec, pode seguir com o design e continuar sem parar. Pode adicionar a permissão para commit e push na master e qualquer outra decisão que surgir da 011a você pode seguir com o recomendado"

**Slice gate**: `pnpm exec vitest run --reporter=verbose <arquivos de teste novos ou tocados da slice>`
**Run unidade**: `pnpm exec vitest run --project unidade --reporter=verbose`
**Run integracao**: `pnpm exec vitest run --project integracao --reporter=verbose`
**Build**: `pnpm build; pnpm typecheck; pnpm lint; pnpm test; pnpm jscpd; pnpm knip`

Antes da S1, fora de slice: commit `docs(specs)` com design e tasks. A S1 traz a migration `11_concurso_escolhido`, aplicada na `kofi` com `migrate deploy` e na de teste pelo `globalSetup`. Sem dependência nova. Um commit e um push por slice (autorizados pelo dono). A feature fecha com o `check_proofs.py` verde (AD-018).

## Slices

- [x] **S1** Concurso escolhido do aluno, ponta a ponta - CHECKOUT-01, CHECKOUT-02, CHECKOUT-03, CHECKOUT-04, CHECKOUT-05, CHECKOUT-06
  Where: migration e `schema.prisma` (`usuarios.concurso_escolhido_id`); `EscolherConcursoReq`/`ConcursoEscolhidoRes` em `contracts/destravamento.ts`; `concurso_ja_escolhido` em `core/erros.ts` e no catálogo de mensagens do `packages/ui` se o catálogo exigir; `consultas/concurso-do-aluno.ts`; `servidor/concurso/concurso-do-aluno.ts`; `POST /api/v1/concurso`; guard no `(aluno)/layout.tsx`; `(escolha)/concurso/page.tsx` e `lista-concursos.tsx`.
- [ ] **S2** Botão "Upgrade" e modal com os Passaportes do concurso, com o evento - CHECKOUT-07, CHECKOUT-08, CHECKOUT-09, CHECKOUT-10, CHECKOUT-11, CHECKOUT-12, CHECKOUT-13, CHECKOUT-14, CHECKOUT-15, CHECKOUT-16, CHECKOUT-17, CHECKOUT-18, CHECKOUT-19, CHECKOUT-20, CHECKOUT-21, CHECKOUT-26
  Where: `AbrirModalReq`, `OfertaRes`, `PONTOS_BLOQUEIO_MODAL`; `modal_destravamento_aberto` em `EVENTOS_PRODUTO`; `core/planos/oferta.ts` e `texto-preco.ts`; `lerPassaportesAVenda` em `consultas/planos.ts`; `servidor/destravamento/oferta.ts`; `POST /api/v1/destravamento/aberturas`; prop `acaoTopo` na `CascaAplicacao` (e o registro em `front-componentes-e-layout.md`); `mostrarUpgrade` no layout e na `CascaAluno`; `_destravamento/` (botão, modal, cartão, textos).
- [ ] **S3** Passo de aceite sem pagamento - CHECKOUT-22, CHECKOUT-23, CHECKOUT-24, CHECKOUT-25
  Where: `_destravamento/passo-aceite.tsx` e a troca de passo no modal; teste de integração que conta `pagamentos`, `assinaturas` e `dados_fiscais_usuario` antes e depois das ações da feature.

## Handoff

**Settled mid-build:** none
**Dispatched:** none
**Walked:** none
