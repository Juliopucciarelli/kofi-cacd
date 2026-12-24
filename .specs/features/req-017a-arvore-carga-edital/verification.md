# req-017a-arvore-carga-edital verification

verified_sha: 5f8428b3d0c49ca4a1f037045f78658e108306c5
fix_pass_sha: 6401b21fb168c6cdfed7ccead1dd5f3cc7ea2322
**Verdict**: FAIL
**Proofs**: `proofs.md` at f887da0
**Verifier**: independent sub-agent (author != verifier)

## Findings

| Finding | Probe | Fix | Closed |
| --- | --- | --- | --- |
| Uma linha que a prévia aceita como válida pode derrubar a importação inteira, o que contraria Q4 ("Importar só as válidas") e ARVORE-07. `validar-linhas.ts` só confere que `ordem`, `min_respostas`, `janela` e as incidências são inteiros `>= 0`, sem olhar o limite da coluna (`smallint` em `min_respostas`/`janela`, `integer` em `ordem` e nas incidências, `numeric(10,2)` em `incidencia_propria`/`incidencia_indice_peso_total`). | Sonda em `kofi_test`: CSV com `F1` (válida) e `F2` com `janela=40000`. A prévia (`analisarCsvArvore`) dá 2 novos e 0 recusadas. `importarAssuntos` lança `PrismaClientKnownRequestError` em `tx.assuntos.createManyAndReturn()` (`arvore.ts:38`), fica `em_andamento` com 0 assuntos gravados e falha igual em cada retentativa, até virar "Falhou". O esperado era gravar `F1` e recusar a linha 3 na coluna `janela`. | Em `erroDosCampos`, recusar com a coluna e o motivo o valor acima do limite da coluna: `min_respostas`/`janela` até 32767, `ordem` e incidências inteiras até 2147483647, `incidencia_propria_tps`/`incidencia_indice_peso_total` abaixo de 10^8. É um critério novo (nova ID) na spec, com teste. | 6401b21 (ARVORE-31) |
| O arquivo guardado na importação não é o conteúdo exato do arquivo enviado (ARVORE-29, Q17): o BOM UTF-8 se perde. O CSV da carga tem BOM, e o próprio teste de ARVORE-29 o inclui. `importador-arvore.tsx:56` lê o arquivo com `escolhido.text()`, e a decodificação UTF-8 do padrão Encoding remove o BOM. A rota guarda `pedido.conteudo` como chegou. | Sonda: `new Blob([EF BB BF + CSV de 133 bytes]).text()` devolve um texto de 133 bytes depois de re-encodado (o original tinha 136), e `startsWith('\uFEFF')` dá `false`. O valor guardado em `importacoes.conteudo` difere do arquivo nesses 3 bytes, e quem comparar pelo hash na auditoria não acha o mesmo arquivo. | No cliente, ler com `new TextDecoder('utf-8', { ignoreBOM: true }).decode(await escolhido.arrayBuffer())`, que mantém o `\uFEFF`; `lerCsvArvore` já o remove antes de ler. Pôr no teste de componente que o corpo enviado começa com `\uFEFF` quando o arquivo tem BOM. | 6401b21 |

## Notes

- O número de linha fica errado na linha logo depois de uma linha só de vírgulas (`,,,,`), que o `skipEmptyLines: 'greedy'` pula. Na sonda, a linha física 6 saiu como 5, e a linha de depois de uma linha vazia saiu certa (8). Afeta só a mensagem de ARVORE-02 (`ler-csv.ts`, cálculo por `trimStart`).
- Um caractere NUL (`\u0000`) num campo de texto também passa na prévia e faz o Postgres recusar a gravação: é o mesmo efeito do primeiro achado (importação inteira em "Falhou"). Sem sonda.
- Se a última tentativa do job expira (15 min) sem lançar erro, o `aoEsgotar` não roda e a importação fica "Em andamento" até a próxima confirmação depois de 1 h, que a fecha como "falhou". A tela mostra "Em andamento" esse tempo todo. Sem sonda; depende do agendador.
- Com uma tentativa expirada e a seguinte rodando ao mesmo tempo, `iniciarProcessamento` da segunda zera `pacotes_processados` enquanto a primeira avança. O progresso na tela fica errado; os dados não mudam (a trava consultiva e o `updateMany ... em_andamento` seguram).
- `paiDeduzido` conta também os filhos recusados ao calcular o prefixo, e um `codigo_edital_literal` de frente mudado no arquivo não tira o literal antigo do banco do mapa. São casos de borda de ARVORE-10 que a carga real não exercita.
- O `proxy.ts` deixa `/api` de fora, então o corpo de até 75 MB não passa pelo limite de corpo do proxy do Next. Conferido, sem achado.
- N1 a N5 conferidos na leitura: `ativo` nunca entra no `update` (N1); CHECK de nível 3 com faixa no banco e recusa em `erroDosCampos` (N2); a prévia só lê (N3); a página passa pelo proxy e as rotas por `rotaAdmin` (N4); índice único parcial mais `ON CONFLICT DO NOTHING`, trava consultiva e o único `(concurso_id, codigo)` (N5).
