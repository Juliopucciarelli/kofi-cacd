# req-018a-importacao-questoes verification

verified_sha: 38fe577beaa603d029f592b798799f82bb7b9e5a
fix_pass_sha: 8a25dd92b2001a0f016b51c06187568664faf064
**Verdict**: FAIL
**Proofs**: `proofs.md` at 681130c
**Verifier**: independent sub-agent (author != verifier)

## Findings

| Finding | Probe | Fix | Closed |
| --- | --- | --- | --- |
| Uma discursiva com um JSON que o Postgres não aceita em `jsonb` (o escape `\u0000` ou um surrogate solto como `\ud800` dentro de um texto de `rubrica_analitica_nc`, `avaliacao_linguistica_banca` ou `cinco_versoes_ancora`) passa na prévia como válida e derruba a importação inteira: nenhuma linha é gravada, nem as válidas, e depois das tentativas a importação fecha como "Falhou". Contraria IMPQ-07 (gravar só as válidas e listar as recusadas) e Q29/IMPQ-12 (caractere nulo recusa a linha com "Caractere nulo no texto"). | `kofi_test`, concurso com subtópico `S1`; CSV com `Q1` certo/errado válida e `D1` discursiva com `rubrica_analitica_nc` = `[{"q":"a\u0000b"}]`: prévia `{"novas":2,"recusadas":[]}`; `importarQuestoes` lança `gravação das questões falhou (P2039)` e o concurso fica com 0 questões (esperado: `Q1` gravada, `D1` recusada na coluna `rubrica_analitica_nc` com "Caractere nulo no texto"). Com `avaliacao_linguistica_banca` = `{"a":"\ud800"}`: prévia sem recusadas, job falha com `P2007`, 0 questões. | Em `erroDoTipo` (`packages/core/src/questoes/validar-linhas.ts`), depois de `JSON.parse`, percorrer o valor lido e recusar a linha quando alguma string (chave ou valor) traz U+0000 ("Caractere nulo no texto") ou um surrogate sem par (motivo de JSON inválido); vira teste em `validar-linhas.test.ts` e no job. | 8a25dd9 |

## Notes

- Ordem dos subtópicos secundários: a base de teste usa a collation `Portuguese_Brazil.1252`, que ordena `ab`/`AC`, `ED_PI_1_A`/`ED_PI_1B` e `x-2`/`x1` diferente do `sort()` do JS; a sonda reimportou cada par e a prévia deu `iguais: 1`, sem mudar `updated_at`, porque `mudou` reordena os dois lados. IMPQ-09 se comportou.
- Numa linha certo/errado ou de múltipla escolha com uma coluna só de discursiva longa demais (ex.: `disciplina` com 70 caracteres), o motivo que sai é "Texto com mais de 64 caracteres", não "Coluna só de discursiva" (IMPQ-29): a checagem de tamanho das colunas comuns vem antes. A linha é recusada do mesmo jeito; só a mensagem difere.
- Lidos sem sonda, sem suspeita: a prévia só lê (N3); a gravação lê o contexto dentro da transação depois da trava consultiva, insere as novas, atualiza só as do arquivo e troca os subtópicos só delas (N1, N2, IMPQ-11); a troca de tipo zera as colunas da discursiva e o CHECK `ck_questoes_por_tipo` com `COALESCE` barra objetiva sem gabarito e discursiva incompleta (N7); `versao + 1` e `questoes.gabarito_alterado` só quando o gabarito muda, com `null` do lado discursivo (IMPQ-10, IMPQ-24); o índice único parcial por `(concurso_id, tipo_ativo)` e `uq_questoes_concurso_codigo` seguram N5; o erro do job sai só com o código do Prisma, e a prévia, a confirmação, a última importação e o painel não devolvem as colunas sigilosas (N6).
