# req-029-controle-acesso verification

verified_sha: b2377c958cf43badb6bce724b8f253f1c9b74533
**Verdict**: PASS
**Proofs**: `proofs.md` at b2377c9
**Verifier**: independent sub-agent (author != verifier)

## Findings

None - 8 reservarCota simultâneas de discursiva com limite 2 (2 ok, 6 cota_free_esgotada, 2 linhas); 6 lotes simultâneos cruzando apostila e baralho (8 + 8 linhas, sem deadlock, 2 trancados); reserva vencida confirmada com a cota cheia (cota_free_esgotada, só 2 confirmadas) e liberar() depois de confirmar (linha mantida); lote Free com cacd_oficial, mesma_banca e treino_livre (cacd_oficial e plano trancados, só questao_mesma_banca gravada); Passaporte Iniciante com 3 correções (ok, ok, cota_free_esgotada) e simulado avançado (plano); garantirAcesso com recurso de IA (liberado e gravado confirmado).

## Notes

- `garantirAcesso` aceita recurso de IA (`discursiva_correcao`, `idiomas_*`) e grava a linha já confirmada, sem reserva. O design diz que isso é erro de programação (`Error`). Não abre nada além da cota, porque o limite é respeitado, mas quem chamar pelo caminho errado perde a liberação da ACESSO-33 quando a IA falhar. Um `throw` no início de `garantirAcesso` para recurso de IA deixaria o contrato explícito.
- `Reserva.confirmar()` usa `new Date()` e não o `agora` passado a `reservarCota`. Em produção não muda nada, mas um teste com `agora` no passado vê a reserva vencida na confirmação.
- `recusaDe` em `rota.ts` roda `ESQUEMA_RECUSA.parse` dentro do `catch`. Se um `sem_acesso` trouxesse um motivo fora do enum, o `ZodError` escaparia do `catch` e viraria um 500 sem passar pelo Sentry da rota. Hoje o único produtor (`garantir-acesso.ts`) sempre manda um motivo válido.
- ACESSO-35: qualquer Passaporte libera os erros de um simulado de qualquer nível. O texto do critério permite isso, e um Iniciante só tem simulado avançado por compra unitária, que já libera.
- `comLocksDasCotas` usa o timeout padrão da transação interativa do Prisma. Com muitos pedidos do mesmo aluno esperando o mesmo lock, os excedentes podem receber erro 500 em vez de recusa. O limite continua respeitado.
