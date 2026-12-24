# req-018a-importacao-questoes Tasks

**Approved**: 2026-12-24 - user: "ok" (à pergunta "Você aprova as 5 partes da `req-018a` e os commits locais: os documentos primeiro, depois um commit por parte, sem push?")

**Slice gate**: `pnpm exec vitest run --reporter=verbose <arquivos de teste da slice>`
**Run unidade**: `pnpm exec vitest run --project unidade --reporter=verbose`
**Run integracao**: `pnpm exec vitest run --project integracao --reporter=verbose`
**Build**: `pnpm build; pnpm typecheck; pnpm lint; pnpm test; pnpm jscpd; pnpm knip`

Antes da S1, fora de slice: commit `docs(specs)` com spec, design, review e tasks. Sem migration e sem dependência nova. Os testes usam CSVs de amostra pequenos escritos no próprio teste; os arquivos convertidos da carga editorial só entram na C1. Toda slice roda também os testes ARVORE-* (`packages/core/src/raiox/`, `packages/db/src/consultas/raiox.integration.test.ts`, `apps/worker/src/jobs/raiox-importar*.test.ts`, `apps/web/app/admin/(painel)/raiox/`, `apps/web/app/api/v1/admin/raiox/`), que provam que a extração não mudou o Raio X.

## Slices

- [x] **S1** Extração do importador comum e a prévia de questões ponta a ponta: escolher o concurso, enviar o CSV e ver o resumo sem gravar nada - IMPQ-01, IMPQ-03, IMPQ-15, IMPQ-17, IMPQ-22, IMPQ-26
  Where:
  - extração (design.md, Code Reuse Analysis): `core/importacao/` (`lerCsv`, `LinhaRecusada`, `emPacotes`), `contracts/importacao.ts`, `servidor/importacao/` (`garantirConcurso`, `LIMITE_CORPO_IMPORTACAO_BYTES`, `escolherConcurso`), `_importacao/` (`ImportadorCsv`, `TelaImportacao`, `AcompanhamentoImportacao`); o Raio X passa a usar essas peças;
  - `core/questoes/` (`lerCsvQuestoes`, `LIMITE_LINHAS_IMPORTACAO_QUESTOES` em `constantes.ts`, `analisarCsvQuestoes` com a contagem de novas), `db/consultas/questoes.ts` (`lerReferenciasImportacao`, `listarQuestoesDoConcurso`, `contarQuestoesPorTipo`);
  - `servidor/questoes/` (prévia e painel), rota `previa`, página `admin/(painel)/questoes/`, `'admin-questoes'` em `DISPONIVEIS`.

  Gate also runs: os testes ARVORE-* listados acima, `apps/web/app/admin/(painel)/_casca/casca-admin.test.tsx`, `apps/web/app/(aluno)/_casca/casca-aluno.test.tsx`, `apps/web/servidor/rotas/rota.integration.test.ts`.
- [ ] **S2** Regras de cada linha na prévia: validação dos campos, alternativas, imagens, nível e o resumo por tipo e por origem - IMPQ-02, IMPQ-06, IMPQ-12, IMPQ-13, IMPQ-14, IMPQ-25
  Where: `core/questoes/validar-linhas.ts` (`validarLinhasQuestoes`, `lerAlternativas`, a regra da célula vazia de design.md, Error Handling); `painel-previa-questoes.tsx` com contagens, por tipo, por origem, gabaritos trocados e recusadas.
- [ ] **S3** Confirmar: importação "Em andamento", job do worker e gravação com os subtópicos - IMPQ-04, IMPQ-05, IMPQ-07, IMPQ-11, IMPQ-21
  Where:
  - `db/consultas/importacoes.ts` com `tipo` e `gravarImportacao` (trava por concurso, design.md, Error Handling); `lerContextoGravacao` e `gravarQuestoesEmPacote` em `questoes.ts`;
  - `FILA_IMPORTAR_QUESTOES`; `apps/worker/src/jobs/importacao.ts` (`processarImportacao`) e `questoes-importar.ts`, registro em `fila.ts`;
  - `servidor/importacao/iniciar-importacao.ts`, serviço e rota de confirmação de questões.

  Gate also runs: `apps/worker/src/fila.integration.test.ts`.
- [ ] **S4** Reimportação segura e a troca de gabarito auditada - IMPQ-08, IMPQ-09, IMPQ-10, IMPQ-24
  Where: a comparação de `analisarCsvQuestoes` (alternativas e subtópicos, design.md, Error Handling); `versao + 1` e `GabaritoTrocado` em `gravarQuestoesEmPacote`; `antesDeConcluir` com `questoes.gabarito_alterado`; rótulo em `core/auditoria/acoes.ts`.

  Gate also runs: `packages/core/src/auditoria/acoes.test.ts`.
- [ ] **S5** Acompanhamento, falha, concorrência e auditoria da importação - IMPQ-16, IMPQ-18, IMPQ-19, IMPQ-20, IMPQ-23
  Where: rota `ultima` de questões; `ultimaImportacaoDoTipo`; ações `questoes.importacao_*` em `acoes.ts`; `aoEsgotar` do job de questões; a tela com `TelaImportacao`.

  Gate also runs: `packages/core/src/auditoria/acoes.test.ts`, `apps/worker/src/registrar-job*.test.ts`.

## Checks

**C1** - Carga real: o dono importa em `/admin/questoes`, na base `kofi`, os 3 arquivos convertidos de `convertidos_018a/` (13.449 certo/errado, 775 múltipla escolha, 2.082 inéditas), acompanha os pacotes e vê "Concluída" em cada um; os 2 itens de múltipla escolha sem alternativas aparecem como recusados; a base termina com 16.304 questões, cada uma com ao menos um subtópico (IMPQ-04, IMPQ-11, IMPQ-12)
Proof: walk feito pelo dono na `kofi` (só ele escreve nessa base fora das migrations), com o worker rodando

**C2** - Conversão dos arquivos da carga para o formato único (Q7, Q12, Q14): `convertidos_018a/relatorio.txt` lista as linhas e o tamanho de cada arquivo, as 2 questões de múltipla escolha que não converteram e as inéditas por classificação (IMPQ-13, IMPQ-15)
Proof: o relatório gerado pelo script de conversão fora do repositório, lido pelo dono antes da C1

## Handoff

**Settled mid-build:**
- S1: o dono aprovou trocar as asserções de CASCA-08 (`DISPONIVEIS` com `admin-questoes`) e CASCA-17 (links com "Questões"): "Pode trocar (Recommended)".
- S1: `emPacotes`, `LinhaRecusada` comum, `AcompanhamentoImportacao` e `TelaImportacao` saem do Raio X na slice que primeiro os usa em questões (S2, S3, S5), não na S1: nada da S1 os chama.
- Depois da S1: o dono incluiu as discursivas como novo tipo em `questoes`, com as 447 oficiais e `padrao_resposta` (spec.md Q15 a Q19). Spec, design e tasks voltam para aprovação antes da S2.
**Dispatched:** none yet
**Walked:** none yet
