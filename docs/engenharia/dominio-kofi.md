# Domínio Kofi CACD — Referência Rápida para Agentes

> Resumo operacional da PRD v2.1 (`docs/engenharia/PRD_Kofi_CACD_v2.1.md`).
> Em caso de dúvida ou conflito, **a PRD vence**. Nunca consulte a spec `v1` antiga
> (tinha regras revogadas: +1/-1, multa de 20%, blur no simulado grátis, bloqueio de
> nível em questões/apostilas, semana de segunda a sexta).

## Números canônicos (use exatamente estes na UI)

| Item | Valor |
|---|---|
| Frentes | 14 (GRAM, LIT, HB, HM, GEO, PI 1, PI 2, ECON 1, ECON 2, DI, DIP, ING, ESP, FR) |
| Edital | **250 itens oficiais** · **389 tópicos e subtópicos** (381 TPS + 8 só 2ª Fase) |
| Apostilas | 720 (360 Iniciante + 360 Avançada, espelhadas 1:1) |
| Questões | 16.306 (13.449 C/E + 775 ME oficiais + 2.082 inéditas C/E) |
| Origem | cacd_oficial 5.153 · mesma_banca 9.071 · inedita 2.082 |
| Flashcards | 6.480 (360 baralhos × 18) |
| Discursivas | 447 oficiais (2011–2026) |
| Simulados | 17/ano, a cada 21 dias, 240 itens C/E, 2 turnos de 210 min |

## Terminologia obrigatória na UI do aluno

- Use: **Kofi** / **Kofi CACD**, **Tela Inicial**, **Raio-X do Edital**, **tópicos e subtópicos**.
- **Nunca** exiba ao aluno: "Alice", "Elora", "nós", "folhas", "Atlas", "dupla revisão cega", "Âncoras 1..5".
  (Esses termos podem existir no código, no banco e no Admin.)
- Idioma pt-BR, fuso `America/Sao_Paulo`, moeda `R$ 1.000,00` (vírgula decimal).

## Planos e acesso (função `podeAcessar` em `packages/core` — sempre no servidor)

- **Free (permanente):** Raio-X, 14 Bibliografias, Mapa de Incidência, Cronograma + recálculos,
  Meu Caderno, Caderno de Erros (treino), Simulados #01 Iniciante e #01 Avançado com pós-simulado **sem blur**.
- **Degustação Free (cotas no servidor):** 8 apostilas, 40 questões `mesma_banca` + 40 `inedita`
  (`cacd_oficial` = cadeado, sem enviar enunciado/gabarito), baralhos dos 8 subtópicos abertos,
  1 dossiê de Atualidades, Idiomas/LIT: Teste de Nível + 3 rodadas em cada uma das 4 frentes + .docx,
  2 Discursivas (vitalício por `usuario_id`). O que já foi aberto dentro da cota continua acessível.
- **Passaporte Iniciante:** 720 apostilas, 16.306 questões + Treino Livre, 6.480 flashcards,
  Atualidades, Idiomas/LIT IA, 17 Simulados Iniciantes.
- **Passaporte Avançado:** tudo do Iniciante + 17 Simulados Avançados + Discursivas IA.
- **Zero bloqueio de nível** em apostilas e questões (RN-029/030). Iniciante vs. Avançado só difere em
  Simulados #02–#17 e Discursivas.
- **Módulos Avulsos:** cada licença ativa libera só o seu módulo (ou o `simulado_id` comprado); acumuláveis.

## Regras de negócio que mais quebram (ver RN-001..042 na PRD)

- **Pontuação do simulado (RN-013):** +1,00 acerto · −0,25 erro · 0,00 branco. Faixa −60 a +240. Corte 120,00.
- **Questões de simulado** (`exclusiva_simulado = true`) nunca aparecem em treino, busca ou cronograma (RN-011).
- **Realização única** por simulado, 2 turnos independentes com cronômetro no servidor (RN-012, NFR-016).
- **Benchmark** só com ≥ 30 concluintes (RN-037).
- **Base de Conhecimento:** status concluído/não concluído com propagação pai↔filhos; acertos/erros
  **nunca** alteram a base (RN-010).
- **Cronograma:** dias ativos de segunda a segunda (1–7), 4–70 h/semana, recálculo ilimitado com
  rate-limit 20/h; tempo do bloco = apostila da trilha de referência + 20 questões + 18 flashcards
  (**nunca** somar as duas apostilas, RN-034).
- **Semana da plataforma (métricas):** sábado 23h59 → sábado 23h59 (RN-007).
- **Pagamento:** Pix à vista ou cartão 1x–12x via Asaas; sem boleto; sem renovação automática;
  arrependimento integral até 7 dias corridos; do 8º dia em diante sem reembolso proporcional (RN-014..017).
- **Parcelas (RN-033):** 1x = à vista; 2x–11x = à vista × (1 + acrescimo_pct); 12x = `preco_12x_fixo_centavos`
  se existir; diferença de arredondamento na 1ª parcela.
- **Upgrade Iniciante → Avançado:** (preço_avançado − preço_iniciante) × dias_restantes ÷ 365, mantém
  data de término, sem voucher (RN-032).
- **Free → pago:** webhook Asaas libera na hora e importa retroativamente os erros do Simulado #01 (RN-024/025).
- **IA:** zero prompt, ficha de tijolo, rubrica ou âncora no navegador (RN-038). Limites: 1.200 chars
  (Idiomas/LIT) e 6.500 chars (Discursivas); tetos invisíveis de 300/mês e 40/mês para pagantes (RN-039).
- **Idiomas:** ignorar silenciosamente falta de maiúscula inicial (RN-040).

## Escopo

- **Onda 1 P0 (15/01/2027, teto 20/01):** tudo exceto NPS, painel visual de métricas e Central de Ajuda dinâmica.
- **P1 (25/01/2027):** REQ-013, REQ-024, REQ-025 (visual — logs gravados desde o Dia 1), REQ-028.
- **Onda 2 (fev/2027):** vídeo HLS, grupos, Corpo/Foco, upgrade multi-avulso. **Não implementar agora.**
- **Fora do escopo:** app nativo, offline, login aluno por e-mail/senha, boleto, venda fora do Brasil,
  renovação automática, downgrade, 2FA admin, coleta de sexo/idade.
