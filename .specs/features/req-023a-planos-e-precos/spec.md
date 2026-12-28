# req-023a-planos-e-precos Specification

**Approved**: 2026-12-28 - user: "Aprovo" (à pergunta "Você aprova a spec da req-023a (PLANOS-01 a PLANOS-18, em .specs/features/req-023a-planos-e-precos/spec.md) e o AD-019, com Design e Tasks como próximos passos?"); emenda de 2026-12-28 com PLANOS-19 - user: "Só envia o que mudou (Recommended)" (à pergunta Q16, cuja opção dizia que a aprovação da spec é regravada com essa resposta)

## Problem Statement

Os preços dos planos estão só na base, gravados pela carga inicial, e nenhum Admin consegue mudá-los. A PRD previa preço à vista, 12x fixo, tabela de acréscimo de 2x a 12x e 10 módulos avulsos. O dono simplificou a venda da Onda 1: cada concurso tem 2 planos (Passaporte Iniciante e Passaporte Avançado), com um preço cheio; os juros do cartão são do Asaas e o aluno paga no momento do pagamento; o Pix tem desconto. Sem esta tela, o modal de destravamento (`011a`) e o checkout (`011b`) não têm de onde ler o preço.

## Goals

- [ ] O Admin define o preço cheio dos 2 Passaportes de cada concurso e o desconto do Pix, e vê na hora quanto o Pix custa.
- [ ] Toda mudança fica na auditoria e só vale para compras novas.
- [ ] Os 10 avulsos saem de venda nesta onda.

## Out of Scope

| Feature | Reason |
| --- | --- |
| Editar tabela de acréscimo de 2x a 12x e 12x fixo | Q1 e Q3: os juros do cartão são do Asaas e definidos no momento do pagamento; a tabela e as colunas saem da base (Q14, AD-019) |
| Cálculo das parcelas do cartão e repasse dos juros do Asaas | É do checkout no cartão (`011c`) |
| Módulos avulsos (preço, venda, `preco_cartao_fixo_centavos`) | Q2: "vamos deixar isso para a proxima onda" |
| Editar nome, descrição, duração, parcelas máximas e "ativo" do plano | Q3: "Só o preço full de cada plano" |
| Vouchers | São da `023b`, na mesma página do menu |
| Comprar planos de mais de um concurso | Q2 diz que o aluno pode; a compra é do checkout (`011a`, `011b`) |
| Criar concurso | É da `016`; aqui o Admin só dá preço aos planos de um concurso que já existe |

---

## Must never

| # | Must never | Criterion |
| --- | --- | --- |
| N1 | Um preço ou o desconto do Pix mudar sem registro de quem mudou, quando, valor anterior e valor novo | PLANOS-08 |
| N2 | Uma mudança de preço alterar o valor de pagamento já criado ou de licença já existente | PLANOS-10 |
| N3 | Gravar preço zero, negativo ou acima de R$ 100.000,00, ou desconto que deixe o Pix em zero ou acima do preço cheio | PLANOS-06, PLANOS-07, PLANOS-03 |
| N4 | Aluno ou visitante ler ou alterar preços pela rota do Admin | PLANOS-13 |

## External behavior

None - a tela e o cálculo do Pix usam só o Postgres do próprio sistema; o Asaas só entra no checkout (`011b`, `011c`).

## Assumptions & Open Questions

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Teste antigo da carga inicial | `packages/db/src/seed/semear.integration.test.ts` deixa de conferir as 3 colunas removidas e passa a conferir `ativo` dos 12 produtos, sem perder as outras asserções | As colunas deixam de existir (Q14); o teste não compila sem o ajuste | y - Q15 |

**Open questions:** none - all resolved or logged above.

## Answers

- Q1 Acréscimo do cartão de 2x a 11x: "O cliente sempre vai pagar os Juros que será puxado do banco Assas. O valor a vista no pix é que vai ter desconto." (a quebra de linha da resposta virou espaço) - criteria PLANOS-03, PLANOS-04; AD-019; Out of Scope (tabela de acréscimo, parcelas)
- Q2 Campo `preco_cartao_fixo_centavos` dos avulsos: "Por enquanto não vamos pensar nos avulsos, vamos deixar isso para a proxima onda. De início vamos ter um plano para Iniciante e outro Avançado para cada concurso. O usuário pode contratar mais de um concurso. O que vai ser muito incomum." - criteria PLANOS-01, PLANOS-11, PLANOS-14, PLANOS-15; AD-019; Out of Scope (avulsos, mais de um concurso)
- Q3 Campos que o Admin edita: "Só o preço full de cada plano. A forma de pagamento é decidida pelo usuário e as taxas da financeira são definidas no momento do pagamento." - criteria PLANOS-01, PLANOS-04; AD-019; Out of Scope (outros campos, parcelas); Assumptions (colunas sem uso)
- Q4 Dois Admins salvam o mesmo preço: "Último salvamento vale" - criterion PLANOS-12
- Q5 Como o desconto do Pix é definido: "Percentual único na tela (Recommended)" - a opção dizia: o Admin edita o preço full de cada plano e um percentual de desconto do Pix, o mesmo para todos os planos; Pix = full × (1 − desconto), arredondado ao centavo - criteria PLANOS-02, PLANOS-03, PLANOS-05; Assumptions (alcance do desconto)
- Q6 Valores iniciais do CACD: "Full = Pix atual" - a opção dizia: Iniciante R$ 1.000 e Avançado R$ 1.260 como full, e o desconto do Pix fica em 0% até você definir - criterion PLANOS-16
- Q7 O que fazer com os 10 avulsos: "Desativar na base" - a opção dizia: marcar os avulsos como inativos - criteria PLANOS-14, PLANOS-15
- Q8 Concurso sem os 2 Passaportes: "Admin cria ao salvar (Recommended)" - a opção dizia: a tela mostra os 2 Passaportes com o preço vazio; ao salvar o primeiro preço, o plano é criado para aquele concurso com nome, 365 dias e ativo - criteria PLANOS-11, PLANOS-17
- Q9 O que nunca pode acontecer: "Mudança sem auditoria, Mexer no já vendido, Preço inválido salvo, Não Admin mexer" - criteria PLANOS-08, PLANOS-10, PLANOS-06, PLANOS-07, PLANOS-03, PLANOS-13 (Must never N1 a N4)
- Q10 Faixa do desconto e arredondamento: "0% a 50%, centavo mais próximo (Recommended)" - a opção dizia: aceita de 0% a 50%, com até 2 casas decimais (ex.: 7,25%); Pix = full × (1 − desconto), arredondado ao centavo mais próximo (meio centavo sobe) - criteria PLANOS-03, PLANOS-07
- Q11 Alcance do desconto do Pix: "Um por concurso" - criteria PLANOS-01, PLANOS-05, PLANOS-11
- Q12 Como a tela salva: "Um formulário, um Salvar (Recommended)" - a opção dizia: os 3 campos num formulário com um botão "Salvar"; grava só o que mudou, e cada valor mudado gera uma linha de auditoria - criteria PLANOS-04, PLANOS-09
- Q13 Colunas sem uso (`preco_12x_fixo_centavos`, `preco_cartao_fixo_centavos`, `parcelas_max`): "Limpa para não ficar lixo na base." - criterion PLANOS-18
- Q14 Remover as colunas ou só os valores: "Remover colunas e tabela (Recommended)" - a opção dizia: uma migration, nas bases kofi e de teste, remove `preco_12x_fixo_centavos`, `preco_cartao_fixo_centavos` e `parcelas_max` de `planos_precos` e a tabela `parcelamento_acrescimos` - criterion PLANOS-18; AD-019
- Q15 Ajustar o teste antigo da carga inicial: "Pode ajustar (Recommended)" - a opção dizia: ele deixa de conferir as 3 colunas e passa a conferir o 'ativo' dos 12 produtos; as outras asserções ficam - criteria PLANOS-14, PLANOS-18; Assumptions (teste antigo)
- Q16 Campo que o Admin não tocou na tela (achado R1 da revisão do plano): "Só envia o que mudou (Recommended)" - a opção dizia: o formulário manda só os campos que o Admin alterou na tela; um campo que ele não tocou nunca sobrescreve o gravado; "o último salvamento vale" continua valendo para o mesmo campo; entra o critério PLANOS-19, e a aprovação da spec é regravada com a resposta - criterion PLANOS-19

## User Stories

### P1: Preço cheio dos Passaportes e desconto do Pix ⭐ MVP

**User Story**: Como Admin, quero definir o preço cheio do Passaporte Iniciante e do Passaporte Avançado de cada concurso e o desconto do Pix, para que o modal de destravamento e o checkout vendam pelo preço certo.

**Why P1**: Sem preço editável, nenhuma venda da Onda 1 tem fonte. É o centro do REQ-023 na forma que o dono decidiu (Q1 a Q3).

**Acceptance Criteria**:

1. **PLANOS-01** WHEN o Admin abre `/admin/planos` com um concurso escolhido THEN o sistema SHALL mostrar só os 2 Passaportes desse concurso, "Passaporte Iniciante Anual" e "Passaporte Avançado Anual", cada um com o campo "Preço cheio" preenchido com o `preco_vista_centavos` gravado, e o campo "Desconto do Pix (%)" com o desconto gravado para esse concurso.
2. **PLANOS-02** WHEN o Admin muda o preço cheio ou o desconto na tela, antes de salvar THEN o sistema SHALL mostrar, ao lado de cada Passaporte, "Pix: R$ <valor>" calculado com o preço e o desconto digitados.
3. **PLANOS-03** The system SHALL calcular o preço do Pix como preço cheio × (1 − desconto ÷ 100), arredondado ao centavo mais próximo com meio centavo para cima (R$ 1.078,80 com 7,25% dá R$ 1.000,59), sempre entre R$ 0,01 e o preço cheio.
4. **PLANOS-04** WHEN o Admin preenche "Preço cheio" de um Passaporte no formato brasileiro ("1.078,80") e usa "Salvar", o único botão do formulário dos 3 campos, THEN o sistema SHALL gravar o valor em centavos no `preco_vista_centavos` desse plano e mostrar "Preços salvos.".
5. **PLANOS-05** WHEN o Admin muda "Desconto do Pix (%)" e usa "Salvar" THEN o sistema SHALL gravar o novo desconto do concurso escolhido, que vale para os 2 Passaportes dele e não muda o de outro concurso, e mostrar "Preços salvos.".
6. **PLANOS-06** IF um preço cheio enviado é vazio num plano que já existe, zero, negativo, acima de R$ 100.000,00 ou com mais de 2 casas decimais THEN o sistema SHALL responder 400 (`entrada_invalida`), não gravar nenhum valor do envio e mostrar no campo "Informe um preço entre R$ 0,01 e R$ 100.000,00.".
7. **PLANOS-07** IF o desconto enviado é menor que 0, maior que 50 ou tem mais de 2 casas decimais THEN o sistema SHALL responder 400 (`entrada_invalida`), não gravar nenhum valor do envio e mostrar no campo "Informe um desconto entre 0% e 50%, com até 2 casas decimais.".
8. **PLANOS-08** WHEN um salvamento muda um preço ou o desconto THEN o sistema SHALL gravar, na mesma transação, uma linha de auditoria por valor mudado com o Admin, a data, o valor anterior e o valor novo, e a página `/admin/auditoria` SHALL mostrá-la como "Preço do plano alterado" ou "Desconto do Pix alterado".
9. **PLANOS-09** WHEN o Admin salva um valor igual ao gravado THEN o sistema SHALL não gravar esse valor de novo nem criar linha de auditoria para ele.
10. **PLANOS-10** WHEN um preço ou o desconto muda THEN o sistema SHALL manter sem alteração os valores de todo `pagamentos` e o plano e as datas de toda `assinaturas` já gravados.
11. **PLANOS-11** WHERE o concurso escolhido não tem um dos 2 Passaportes na base, the system SHALL mostrar esse Passaporte com "Preço cheio" vazio, e salvar com o campo vazio SHALL não criar o plano; o concurso sem desconto gravado SHALL mostrar "Desconto do Pix (%)" com 0.
12. **PLANOS-12** WHEN dois salvamentos do mesmo preço chegam um depois do outro THEN o sistema SHALL gravar o valor do último, e a auditoria do último SHALL ter como valor anterior o valor do primeiro.
13. **PLANOS-13** IF quem chama a leitura ou o salvamento de preços do Admin não tem sessão de Admin THEN o sistema SHALL responder 401 sem sessão e 403 com sessão de aluno, sem ler nem gravar preço.
14. **PLANOS-19** WHEN o Admin salva o formulário THEN o sistema SHALL enviar e gravar só os campos que ele alterou na tela, e um campo que ele não alterou SHALL não sobrescrever o valor gravado nem ser recusado, mesmo que outro Admin tenha mudado esse valor depois que a tela abriu.

**Independent Test**: Com o CACD, abrir `/admin/planos`, mudar o Iniciante para "1.078,80" e o desconto para "7,25", ver "Pix: R$ 1.000,59" antes de salvar, salvar, recarregar e ver os valores gravados e as 2 linhas em `/admin/auditoria`.

---

### P2: Avulsos fora de venda e concursos novos

**User Story**: Como Admin, quero que só os Passaportes estejam à venda e que um concurso novo ganhe os seus 2 Passaportes quando eu der o preço, para vender cada concurso sem mexer na base.

**Why P2**: O CACD já tem os 2 Passaportes; os avulsos e os concursos novos vêm logo depois.

**Acceptance Criteria**:

1. **PLANOS-14** The system SHALL ter os 10 produtos avulsos de todos os concursos com `ativo` falso, nas bases `kofi` e de teste e na carga inicial, sem apagar as linhas.
2. **PLANOS-15** The system SHALL deixar sem alteração as `assinaturas` já gravadas de produtos avulsos ao desativá-los.
3. **PLANOS-16** The system SHALL ter, depois desta feature, o Passaporte Iniciante do CACD com preço cheio R$ 1.000,00, o Avançado com R$ 1.260,00 e o desconto do Pix em 0%, de modo que o Pix do CACD fique igual ao preço cheio até o Admin mudar.
4. **PLANOS-17** WHEN o Admin salva um preço cheio para um Passaporte que o concurso não tem THEN o sistema SHALL criar o plano com o código `PASSAPORTE_INICIANTE` ou `PASSAPORTE_AVANCADO`, o tipo `passaporte`, o nome "Passaporte Iniciante Anual (365 dias)" ou "Passaporte Avançado Anual (365 dias)", 365 dias, ativo, e o preço salvo, com a auditoria de PLANOS-08 com valor anterior vazio.
5. **PLANOS-18** The system SHALL ter, nas bases `kofi` e de teste, a tabela `planos_precos` sem as colunas `preco_12x_fixo_centavos`, `preco_cartao_fixo_centavos` e `parcelas_max`, e nenhuma tabela `parcelamento_acrescimos`.

**Independent Test**: Com um concurso sem planos, abrir `/admin/planos`, ver os 2 Passaportes vazios, salvar só o Iniciante e ver o plano criado e o Avançado ainda vazio; conferir na base que os avulsos estão inativos.

---

## Differences from the source

| Source shows | Product shows | Confirmed |
| --- | --- | --- |
| PRD 2.2, RN-033: Passaportes com Pix à vista e cartão em 12x de valor fixo (`preco_12x_fixo_centavos`) | Um preço cheio por Passaporte; o Pix é o preço cheio menos o desconto do Pix; o cartão paga o preço cheio com os juros do Asaas | y - AD-019 |
| PRD REQ-023, RN-033, 3.1: tabela `parcelamento_acrescimos` de 2x a 12x editada pelo Admin | Sem tabela de acréscimo: a tabela é removida da base | y - AD-019 |
| PRD 3.1: `planos_precos` com `preco_12x_fixo_centavos` e `parcelas_max` | Colunas removidas, junto com `preco_cartao_fixo_centavos` | y - AD-019 |
| PRD 2.3: 10 módulos avulsos à venda | Avulsos inativos na Onda 1 | y - AD-019 |

## Sources

- `docs/engenharia/PRD_Kofi_CACD_v2.1.md` - REQ-023 (gestão de planos e preços), 2.2 e 2.3 (produtos e preços), RN-022 (escopo por concurso), RN-033 (cálculo de parcelas, substituído pela AD-019), NFR-012 (cobertura do core), 3.1 (`planos_precos`, `parcelamento_acrescimos`)
- `docs/engenharia/dominio-kofi.md` - planos e produtos
- `docs/engenharia/roteiro-onda-1.md` - linha da `023a` e pergunta 11
- `packages/db/src/seed/dados.ts` - os 12 preços do CACD como estão na `kofi`
- `.specs/STATE.md` - AD-019
