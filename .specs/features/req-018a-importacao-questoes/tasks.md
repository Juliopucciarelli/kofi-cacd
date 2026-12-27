# req-018a-importacao-questoes Tasks

**Approved**: 2026-12-25 - user: "ok" (à pergunta "Você aprova essas 4 partes da `req-018a`, com as duas migrations rodando nas bases `kofi_test` e `kofi`, um commit local de documentos e depois um commit por parte, sem push?"; reaberta depois da S1 pelas discursivas, spec.md Q15 a Q29); a aprovação anterior foi "ok" (à pergunta "Você aprova as 5 partes da `req-018a` e os commits locais: os documentos primeiro, depois um commit por parte, sem push?")

**Slice gate**: `pnpm exec vitest run --reporter=verbose <arquivos de teste da slice>`
**Run unidade**: `pnpm exec vitest run --project unidade --reporter=verbose`
**Run integracao**: `pnpm exec vitest run --project integracao --reporter=verbose`
**Build**: `pnpm build; pnpm typecheck; pnpm lint; pnpm test; pnpm jscpd; pnpm knip`

Antes da S1, fora de slice: commit `docs(specs)` com spec, design, review e tasks. Antes da S2, outro commit `docs(specs)` com a reespecificação das discursivas (spec, design, review, tasks e AD-016). Duas migrations na S2 (`5_tipo_discursiva` e `6_discursivas_em_questoes`), rodadas nas bases `kofi_test` e `kofi`; nenhuma dependência nova. Os testes usam CSVs de amostra pequenos escritos no próprio teste; os arquivos convertidos da carga editorial só entram na C1. Toda slice roda também os testes ARVORE-* (`packages/core/src/raiox/`, `packages/db/src/consultas/raiox.integration.test.ts`, `apps/worker/src/jobs/raiox-importar*.test.ts`, `apps/web/app/admin/(painel)/raiox/`, `apps/web/app/api/v1/admin/raiox/`), que provam que a extração não mudou o Raio X.

## Slices

- [x] **S1** Extração do importador comum e a prévia de questões ponta a ponta: escolher o concurso, enviar o CSV e ver o resumo sem gravar nada - IMPQ-01, IMPQ-03, IMPQ-15, IMPQ-17, IMPQ-22, IMPQ-26
  Where:
  - extração (design.md, Code Reuse Analysis): `core/importacao/` (`lerCsv`, `LinhaRecusada`, `emPacotes`), `contracts/importacao.ts`, `servidor/importacao/` (`garantirConcurso`, `LIMITE_CORPO_IMPORTACAO_BYTES`, `escolherConcurso`), `_importacao/` (`ImportadorCsv`, `TelaImportacao`, `AcompanhamentoImportacao`); o Raio X passa a usar essas peças;
  - `core/questoes/` (`lerCsvQuestoes`, `LIMITE_LINHAS_IMPORTACAO_QUESTOES` em `constantes.ts`, `analisarCsvQuestoes` com a contagem de novas), `db/consultas/questoes.ts` (`lerReferenciasImportacao`, `listarQuestoesDoConcurso`, `contarQuestoesPorTipo`);
  - `servidor/questoes/` (prévia e painel), rota `previa`, página `admin/(painel)/questoes/`, `'admin-questoes'` em `DISPONIVEIS`.

  Gate also runs: os testes ARVORE-* listados acima, `apps/web/app/admin/(painel)/_casca/casca-admin.test.tsx`, `apps/web/app/(aluno)/_casca/casca-aluno.test.tsx`, `apps/web/servidor/rotas/rota.integration.test.ts`.
- [x] **S2** O tipo discursiva no banco e as regras de cada linha na prévia: migrations, validação dos campos, alternativas, imagens, nível, colunas da discursiva, o total "Discursiva" e o resumo por tipo e por origem - IMPQ-01, IMPQ-02, IMPQ-06, IMPQ-12, IMPQ-13, IMPQ-14, IMPQ-25, IMPQ-28, IMPQ-29, IMPQ-31
  Where:
  - migrations `5_tipo_discursiva` e `6_discursivas_em_questoes`, `schema.prisma` e o BASE-12 (design.md, Discursivas; Q27);
  - `core/questoes/validar-linhas.ts` (`validarLinhasQuestoes`, `lerAlternativas`, a regra da célula vazia de design.md, Error Handling, e as regras da discursiva e do caractere nulo);
  - `contarQuestoesPorTipo` com `discursiva` e o total na página (IMPQ-01 reaberta pela discursiva);
  - `painel-previa-questoes.tsx` com contagens, por tipo, por origem, gabaritos trocados e recusadas.

  Gate also runs: `packages/db/prisma/ajustes.integration.test.ts`, `packages/db/prisma/schema.integration.test.ts`.
- [x] **S3** Confirmar: importação "Em andamento", job do worker e gravação com os subtópicos e as colunas da discursiva - IMPQ-04, IMPQ-05, IMPQ-07, IMPQ-11, IMPQ-21, IMPQ-27
  Where:
  - `db/consultas/importacoes.ts` com `tipo` e `gravarImportacao` (trava por concurso, design.md, Error Handling); `lerContextoGravacao` e `gravarQuestoesEmPacote` em `questoes.ts`;
  - `FILA_IMPORTAR_QUESTOES`; `apps/worker/src/jobs/importacao.ts` (`processarImportacao`) e `questoes-importar.ts`, registro em `fila.ts`;
  - `servidor/importacao/iniciar-importacao.ts`, serviço e rota de confirmação de questões;
  - o erro do job relançado só com o código (design.md, Discursivas → Erro no job).

  Gate also runs: `apps/worker/src/fila.integration.test.ts`.
- [x] **S4** Reimportação segura e a troca de gabarito auditada - IMPQ-08, IMPQ-09, IMPQ-10, IMPQ-24
  Where: a comparação de `analisarCsvQuestoes` (alternativas, subtópicos, JSON da discursiva e `valor_pontos`, design.md, Error Handling e Discursivas); a troca de tipo (Q28); `versao + 1` e `GabaritoTrocado` em `gravarQuestoesEmPacote`; `antesDeConcluir` com `questoes.gabarito_alterado`; rótulo em `core/auditoria/acoes.ts`.

  Gate also runs: `packages/core/src/auditoria/acoes.test.ts`.
- [x] **S5** Acompanhamento, falha, concorrência, auditoria da importação e o sigilo da discursiva nas três rotas e na tela - IMPQ-16, IMPQ-18, IMPQ-19, IMPQ-20, IMPQ-23, IMPQ-30
  Where: rota `ultima` de questões; o teste IMPQ-30 com um texto-marca no padrão de resposta (prévia, confirmação, última e HTML da página); `ultimaImportacaoDoTipo`; ações `questoes.importacao_*` em `acoes.ts`; `aoEsgotar` do job de questões; a tela com `TelaImportacao`.

  Gate also runs: `packages/core/src/auditoria/acoes.test.ts`, `apps/worker/src/registrar-job*.test.ts`.
- [x] **S6** Fix pass do Validate: `questao_fonte`, `caderno` e `limite_oficial` ampliados (Q30, Q32, Q33) e o JSON da discursiva que o `jsonb` recusa vira linha recusada (finding do Verifier) - IMPQ-32
  Where: migrations `7_ampliar_fonte_e_limite` e `8_ampliar_caderno`, rodadas nas bases `kofi_test` e `kofi`; `schema.prisma`; `LIMITE_DA_COLUNA` e `textoQueOJsonbRecusa` em `core/questoes/validar-linhas.ts`.

  Gate also runs: `packages/core/src/questoes/validar-linhas.test.ts`, `packages/db/prisma/ajustes.integration.test.ts`, `apps/worker/src/jobs/questoes-importar.integration.test.ts`.

## Checks

**C1** - Carga real: o dono importa em `/admin/questoes`, na base `kofi`, os 4 arquivos convertidos de `convertidos_018a/` (13.449 certo/errado, 775 múltipla escolha, 2.082 inéditas, 447 discursivas), acompanha os pacotes e vê "Concluída" em cada um; os 2 itens de múltipla escolha sem alternativas aparecem como recusados; a base termina com 16.751 questões (447 discursivas), cada uma com ao menos um subtópico (IMPQ-04, IMPQ-11, IMPQ-12, IMPQ-27)
Proof: walk feito pelo dono na `kofi` (só ele escreve nessa base fora das migrations), com o worker rodando

**C2** - Conversão dos arquivos da carga para o formato único (Q7, Q12, Q14, Q21, Q23, Q26): `convertidos_018a/relatorio.txt` lista as linhas e o tamanho de cada arquivo, as 2 questões de múltipla escolha que não converteram, as inéditas por classificação e as 447 discursivas por disciplina; o arquivo das discursivas traz o cabeçalho com `gabarito` vazio (R11), a âncora 1 em `padrao_resposta` e cada subtópico uma vez (IMPQ-13, IMPQ-15, IMPQ-28)
Proof: walk feito pelo dono: lê o relatório gerado pelo script de conversão fora do repositório antes da C1

## Handoff

**Settled mid-build:**
- S1: o dono aprovou trocar as asserções de CASCA-08 (`DISPONIVEIS` com `admin-questoes`) e CASCA-17 (links com "Questões"): "Pode trocar (Recommended)".
- S1: `emPacotes`, `LinhaRecusada` comum, `AcompanhamentoImportacao` e `TelaImportacao` saem do Raio X na slice que primeiro os usa em questões (S2, S3, S5), não na S1: nada da S1 os chama.
- Depois da S1: o dono incluiu as discursivas como novo tipo em `questoes`, com as 447 oficiais e `padrao_resposta` (spec.md Q15 a Q19). Spec, design e tasks voltam para aprovação antes da S2.
- S2: `ck_questoes_por_tipo` vai dentro de `COALESCE(…, false)`: um CHECK que dá NULL aceita a linha, e o teste IMPQ-31 pegou a objetiva sem gabarito passando. As migrations 5 e 6 rodaram nas bases `kofi_test` e `kofi` em 2026-12-25.
- S2: o teste IMPQ-03 da S1 passou a usar um concurso com subtópicos e a sigla dele no CSV, porque a validação de IMPQ-12 recusaria as linhas; a asserção (`novas: 2`, nada gravado) não mudou.
- S2: `LinhaRecusada` comum (core e contracts) e o painel da prévia (`_importacao/painel-previa.tsx`, contagens, grupos de totais e recusadas) saem do Raio X; `Totais` fica só com três colunas, que as duas páginas usam.
- S3: `gravarImportacao` recebe `abrirGravacao(tx)`, que lê o contexto dentro da transação depois da trava e devolve quem grava cada pacote; o Raio X passa por ela sem mudar o comportamento (ARVORE-* verdes). As ações `questoes.importacao_*` entram em `acoes.ts` já na S3, porque a confirmação e o fechamento as gravam; o teste IMPQ-23 fica na S5. O erro da gravação de questões sai sem `cause`, com uma supressão justificada do lint `preserve-caught-error`: o Sentry mandaria a `cause` com o meta do Prisma.
- S5: `AcompanhamentoDeImportacao` e `TelaImportacao` vão para `_importacao/`; os componentes do Raio X (`acompanhamento-importacao.tsx`, `tela-raiox.tsx`) ficam como embrulhos finos no lugar, então os testes da `017a` não mudam de arquivo nem de asserção. Os contratos da última importação passam a `UltimaImportacaoReq`/`UltimaImportacaoRes` em `contracts/importacao.ts`. Na tela de questões as contagens são "Criadas", "Alteradas", "Mantidas" e "Recusadas".
- Validate: a prova da C2 era uma frase sem a marca de walk, e o `check_proofs` a rodou como comando (exit 127). Ela passa a dizer "walk", como a C1; o que a C2 confere não muda.
**Dispatched:** Verifier em 2026-12-26, sobre `681130c` (diff `d294564..681130c`); sem captura, sem sub-agente de telas
**Walked:** C1 e C2 não feitas: em 2026-12-27 a base `kofi` tinha 0 questões e nenhuma importação de questões, e o dono decidiu: "Pule essa verificação e passe para a próxima etapa". A carga real dos 4 arquivos de `convertidos_018a/` fica pendente com o dono.
