# req-023a-planos-e-precos Tasks

**Approved**: 2026-12-28 - user: "ok, aprovado" (à pergunta "Você aprova as tasks (S1 a S5) e os commits locais, um de docs e um por slice, sem push?")

**Slice gate**: `pnpm exec vitest run --reporter=verbose <arquivos de teste novos ou tocados da slice>`
**Run unidade**: `pnpm exec vitest run --project unidade --reporter=verbose`
**Run integracao**: `pnpm exec vitest run --project integracao --reporter=verbose`
**Build**: `pnpm build; pnpm typecheck; pnpm lint; pnpm test; pnpm jscpd; pnpm knip`

Antes da S1, fora de slice: commit `docs(specs)` com spec, design, review, tasks e a AD-019 no `STATE.md`. A migration `10_planos_precos_onda1` é uma só (backend.md: uma por feature), nasce na S1 e roda nas bases `kofi` e de teste. Dependência nova na S1: `react-number-format` (`bibliotecas.md`), instalada com o `minimumReleaseAge` do pnpm. O teste antigo `packages/db/src/seed/semear.integration.test.ts` é ajustado na S1 (Q15). A feature fecha com o `check_proofs.py` verde (AD-018).

## Slices

- [ ] **S1** A base da regra nova e a página que lê os preços: migration, carga inicial, `calcularPrecoPix`, contratos, `lerPrecos`, `GET /api/v1/admin/planos` e `/admin/planos` com o seletor de concurso, os 2 Passaportes e o desconto - PLANOS-01, PLANOS-03, PLANOS-14, PLANOS-15, PLANOS-16, PLANOS-18
  Where:
  - migration `10_planos_precos_onda1` e `schema.prisma`; `seed/dados.ts` e `seed/semear.ts` (sem as 3 colunas, `ativo` por produto); ajuste de `semear.integration.test.ts`;
  - `core/planos/preco-pix.ts`, `core/formatacao/moeda.ts`; `contracts/planos.ts`;
  - `db/consultas/planos.ts` (`lerPrecos`); `servidor/planos/precos.ts` (`lerPrecosDoAdmin`, `lerPrecosPorConcurso`); a rota `GET`;
  - `CampoMoeda`, `CampoPercentual` e `CampoNumeroFormatado` em `packages/ui`; `admin/(painel)/planos/` (`page.tsx`, `tela-planos.tsx`, `formulario-precos.tsx` só com os valores carregados).
- [ ] **S2** Salvar o preço cheio, com o Pix ao vivo, a recusa do preço inválido e a auditoria - PLANOS-02, PLANOS-04, PLANOS-06, PLANOS-08, PLANOS-13
  Where: `salvarPrecos` (preço de plano existente, trava do concurso, auditoria `planos.preco_alterado`), `entidade` nova em `RegistroAuditoria`, o rótulo em `core/auditoria/acoes.ts`, `salvarPrecosDoAdmin`, a rota `PUT`, o envio e o "Pix: R$ …" no `formulario-precos.tsx`, `SUCESSOS.precos_salvos`.
- [ ] **S3** Salvar o desconto do Pix do concurso - PLANOS-05, PLANOS-07
  Where: o passo do desconto em `salvarPrecos` (auditoria `concursos.desconto_pix_alterado`), o rótulo em `acoes.ts`, o `CampoPercentual` no envio.
- [ ] **S4** Só o que mudou: campo não tocado, valor igual, último salvamento e o que já foi vendido - PLANOS-09, PLANOS-10, PLANOS-12, PLANOS-19
  Where: o `dirtyFields` no envio do `formulario-precos.tsx`; a chave ausente e o valor igual pulados em `salvarPrecos`; teste com assinatura e pagamento gravados.
- [ ] **S5** Concurso sem os Passaportes: campo vazio e plano criado ao salvar - PLANOS-11, PLANOS-17
  Where: o `INSERT ... ON CONFLICT` e `NOMES_PASSAPORTE` em `db/consultas/planos.ts`; o Passaporte vazio e o Pix escondido no `formulario-precos.tsx`.

## Handoff

**Settled mid-build:** none
**Dispatched:** none
**Walked:** none
