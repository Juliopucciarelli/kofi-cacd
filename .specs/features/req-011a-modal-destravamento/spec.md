# req-011a-modal-destravamento Specification

**Approved**: 2026-12-29 - user: "Aprovo a spec, pode seguir com o design e continuar sem parar."; emenda de 2026-12-29 com Q13 (só concursos ativos contam) - user: "qualquer outra decisão que surgir da 011a você pode seguir com o recomendado"

## Problem Statement

O aluno não tem por onde ver os planos nem quanto custam. Os preços já são editados pelo Admin (`023a`), mas nenhuma tela do aluno os mostra, e o aluno nem tem um concurso escolhido de onde tirar os preços. Sem o modal de destravamento, o checkout (`011b`) não tem por onde começar, e o painel de métricas (REQ-025) não sabe de onde vêm as intenções de compra.

## Goals

- [ ] O aluno tem um concurso escolhido desde o primeiro acesso, e é desse concurso que vêm os planos e os preços.
- [ ] O aluno sem Passaporte ou com o Iniciante abre, pelo botão "Upgrade" do cabeçalho, os Passaportes que ainda não tem, com o preço gravado pelo Admin no Pix e no cartão.
- [ ] Cada abertura do modal fica em `eventos_produto` com o ponto de bloqueio.
- [ ] O passo de aceite do checkout já aparece, sem gravar nem cobrar nada até a `011b`.

## Out of Scope

| Feature | Reason |
| --- | --- |
| Pagamento por Pix, dados fiscais, gravação do aceite e ativação da licença | São da `011b`; aqui "Prosseguir para pagamento" fica desabilitado (Q7) |
| Cartão de crédito e parcelas | É da `011c` |
| Módulo avulso no modal | Avulsos inativos na Onda 1 (AD-019) |
| Upgrade proporcional do Iniciante para o Avançado | É da `030`; até lá o Avançado aparece pelo preço cheio, com aviso (Q6) |
| Abrir o modal a partir de um item trancado (apostila, questão, simulado, discursiva) | As telas desses itens chegam com a `005`, a `006`, a `007b`, a `009` e a `036a`, que abrem o modal com o próprio ponto de bloqueio |
| Trocar de concurso ou estudar mais de um concurso | Q5: "Depois vamos incluir a opção dele adicionar outro concurso" |
| NFS-e | É da `011d`, que depende da pergunta 13 do roteiro (Q8) |
| Vouchers | São da `023b` |

---

## Must never

| # | Must never | Criterion |
| --- | --- | --- |
| N1 | O modal mostrar um preço cheio ou de Pix diferente do gravado pelo Admin no momento da abertura | CHECKOUT-12, CHECKOUT-13, CHECKOUT-14 |
| N2 | Uma ação da 011a gravar cobrança, pagamento, licença ou aceite, chamar o Asaas, ou habilitar "Prosseguir para pagamento" | CHECKOUT-23, CHECKOUT-25 |
| N3 | O aluno ver à venda um Passaporte que já tem ativo, o aluno com Avançado ver o botão "Upgrade", ou um módulo avulso aparecer à venda | CHECKOUT-08, CHECKOUT-11, CHECKOUT-16 |
| N4 | O modal mostrar planos ou preços de um concurso que não é o escolhido pelo aluno, ou o aluno trocar de concurso depois da escolha | CHECKOUT-04, CHECKOUT-06, CHECKOUT-17 |

## External behavior

None - os preços, o concurso escolhido e o evento ficam no Postgres do próprio sistema; o Asaas só entra na `011b` e nenhuma ação desta feature o chama (CHECKOUT-25).

## Assumptions & Open Questions

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Alunos já cadastrados, que entraram antes desta feature | Ganham o concurso escolhido no próximo acesso, pelas mesmas regras do primeiro acesso (CHECKOUT-01, CHECKOUT-02) | Nenhum aluno tem concurso gravado hoje; Q5 manda considerar o concurso único "o concurso selecionado pelo aluno no primeiro acesso" | y - Q5 |

**Open questions:** none - all resolved or logged above.

## Answers

- Q1 Onde o modal abre na 011a: "Botão \"Upgrade\" no lado direito do header (aparece somente para quem é free ou tem o plano iniciante)" - criteria CHECKOUT-07, CHECKOUT-08, CHECKOUT-09; AD-021
- Q2 O que o "Assinar" de cada Passaporte faz: "Abre o modal de aceite" - a opção dizia: abre o passo do protótipo com o aceite dos Termos e o 'Prosseguir para pagamento' desabilitado; puxa parte da 011b para cá - criteria CHECKOUT-22, CHECKOUT-23, CHECKOUT-24; AD-021
- Q3 Como o preço aparece: "Pix e cartão (Recommended)" - a opção dizia: 'R$ 1.134,00 no Pix' em destaque e, abaixo, 'ou R$ 1.260,00 no cartão, em até 12x'; com 0% de desconto, mostra um só valor: 'R$ 1.260,00 no Pix ou no cartão, em até 12x' - criteria CHECKOUT-12, CHECKOUT-13, CHECKOUT-22
- Q4 Quais Passaportes o modal mostra: "Só o que falta (Recommended)" - a opção dizia: o aluno Free vê os 2 Passaportes; o aluno com Iniciante vê só o Avançado, sem oferta de upgrade, que é da 030; o aluno com Avançado não abre o modal; um Passaporte sem preço não aparece; sem nenhum, o modal diz 'Os planos deste concurso ainda não estão à venda.' - criteria CHECKOUT-08, CHECKOUT-10, CHECKOUT-11, CHECKOUT-15, CHECKOUT-16
- Q5 De qual concurso vêm os planos: "Na área do aluno, ele deve escolher um concurso no primeiro acesso à plataforma. A partir daí ele sempre vai logar no concurso selecionado. Depois vamos incluir a opção dele adicionar outro concurso, e quando tiver essa opção, ele vai ter que trocar o concurso toda vez que ele acessar a plataforma. Se tiver só um concurso cadastrado, considerar este o concurso selecionado pelo aluno no primeiro acesso." - criteria CHECKOUT-01 a CHECKOUT-06, CHECKOUT-17; AD-021; Assumptions (alunos já cadastrados); Out of Scope (troca de concurso)
- Q6 Preço do Avançado para quem tem o Iniciante, até a 030: "Preço cheio, com aviso (Recommended)" - a opção dizia: mostra o preço cheio do Avançado com a frase 'O upgrade com desconto proporcional aos dias restantes chega em breve.'; a 030 troca o preço pelo proporcional - criterion CHECKOUT-11; AD-021
- Q7 "Prosseguir para pagamento" depois do aceite marcado: "Segue desabilitado (Recommended)" - a opção dizia: o botão continua desabilitado com 'Pagamento disponível em breve'; o aceite ainda não é gravado; a 011b liga o botão e grava o aceite - criteria CHECKOUT-23, CHECKOUT-25; AD-021
- Q8 Textos do protótipo: "Literal, sem a NFS-e (Recommended)" - a opção dizia: copia os textos dos cartões e do aceite como estão no protótipo, menos a linha da NFS-e, que volta com a 011d - criteria CHECKOUT-10, CHECKOUT-22; AD-021
- Q9 Onde entra a escolha do concurso: "Dentro da 011a (Recommended)" - a opção dizia: a 011a grava o concurso do aluno no primeiro acesso; com um só concurso cadastrado, grava sem perguntar; com mais de um, mostra uma tela 'Escolha seu concurso' antes da Tela Inicial; não há troca de concurso; o modal usa esse concurso - criteria CHECKOUT-01 a CHECKOUT-06; AD-021
- Q10 O que nunca pode acontecer: "Preço diferente do Admin, Pagamento ou aceite gravado, Plano já comprado ou avulso, Outro concurso" - criteria CHECKOUT-04, CHECKOUT-06, CHECKOUT-08, CHECKOUT-11 a CHECKOUT-14, CHECKOUT-16, CHECKOUT-17, CHECKOUT-23, CHECKOUT-25 (Must never N1 a N4)
- Q11 Tela de escolha do concurso: "Página /concurso simples (Recommended)" - a opção dizia: antes de qualquer página do aluno, /concurso mostra 'Escolha seu concurso' e um botão por concurso, em ordem de nome; um clique grava a escolha e leva à Tela Inicial; sem concurso cadastrado, mostra 'Nenhum concurso disponível no momento.'; quem já escolheu e abre /concurso vai para a Tela Inicial; o layout segue o design system - criteria CHECKOUT-02 a CHECKOUT-05; AD-021
- Q13 Quais concursos contam como "cadastrados" para a escolha (achado do Design: a base tem o CACD `ativo` e o TJSP em `rascunho`): decidido pela opção recomendada, sob a delegação "qualquer outra decisão que surgir da 011a você pode seguir com o recomendado" - só os concursos com status `ativo` contam e aparecem em `/concurso`; um concurso em rascunho ou inativo nunca é oferecido nem gravado - criteria CHECKOUT-01, CHECKOUT-02, CHECKOUT-05, CHECKOUT-06
- Q12 Carregamento, falha e tela pequena: "Padrão do design system (Recommended)" - a opção dizia: enquanto carrega, esqueleto no lugar dos cartões; se falhar, EstadoErro com 'Não foi possível carregar os planos.' e 'Tentar novamente'; abaixo de 768 px, os cartões ficam um embaixo do outro e o modal rola; fecha com Esc, com o X ou clicando fora - criteria CHECKOUT-20, CHECKOUT-21

## User Stories

### P1: Concurso escolhido do aluno ⭐ MVP

**User Story**: Como aluno, quero ter o meu concurso escolhido desde o primeiro acesso, para que a plataforma me mostre os planos e os preços do concurso que eu estudo.

**Why P1**: Os planos e os preços são por concurso (AD-019); sem concurso escolhido, o modal não sabe o que mostrar.

**Acceptance Criteria**:

1. **CHECKOUT-01** WHEN um aluno sem concurso escolhido abre uma página da área do aluno e há exatamente um concurso ativo THEN o sistema SHALL gravar esse concurso como o concurso escolhido do aluno e mostrar a página pedida, sem passar por `/concurso`.
2. **CHECKOUT-02** WHEN um aluno sem concurso escolhido abre uma página da área do aluno e não há exatamente um concurso ativo THEN o sistema SHALL levá-lo a `/concurso`, que mostra o título "Escolha seu concurso" e um botão com o nome de cada concurso ativo, em ordem alfabética de nome; concurso em rascunho ou inativo SHALL não aparecer (Q13).
3. **CHECKOUT-03** WHEN o aluno usa o botão de um concurso em `/concurso` THEN o sistema SHALL gravar esse concurso como o concurso escolhido do aluno e levá-lo a `/inicio`.
4. **CHECKOUT-04** WHEN um aluno com concurso escolhido abre `/concurso`, sai e entra de novo, ou abre qualquer página do aluno THEN o sistema SHALL manter o mesmo concurso escolhido, sem oferecer troca, e levar quem abriu `/concurso` a `/inicio`.
5. **CHECKOUT-05** IF não há concurso ativo THEN `/concurso` SHALL mostrar "Nenhum concurso disponível no momento." e nenhum botão.
6. **CHECKOUT-06** IF o pedido de gravar a escolha traz um concurso que não existe ou não está ativo THEN o sistema SHALL responder 400 (`entrada_invalida`) sem gravar nada; IF o aluno já tem concurso escolhido THEN o pedido SHALL ser recusado com 409 e o concurso gravado SHALL ficar o mesmo.

**Independent Test**: Com só o CACD cadastrado, um aluno novo entra e chega a `/inicio` com o CACD gravado; com um segundo concurso, outro aluno novo cai em `/concurso`, escolhe e não consegue trocar depois.

---

### P2: Modal de destravamento pelo botão "Upgrade" ⭐ MVP

**User Story**: Como aluno sem Passaporte ou com o Iniciante, quero abrir pelo cabeçalho os Passaportes que ainda não tenho, com o preço do Pix e do cartão, para decidir a compra.

**Why P2**: É o centro do REQ-011 na forma que o dono decidiu (Q1, Q3, Q4) e a porta de entrada da venda (`011b`).

**Acceptance Criteria**:

1. **CHECKOUT-07** WHERE o aluno não tem Passaporte ativo ou tem o Passaporte Iniciante ativo no concurso escolhido, the system SHALL mostrar o botão "Upgrade" no lado direito do cabeçalho de toda página da área do aluno.
2. **CHECKOUT-08** WHERE o aluno tem o Passaporte Avançado ativo no concurso escolhido, the system SHALL não mostrar o botão "Upgrade" em nenhuma página do aluno.
3. **CHECKOUT-09** WHEN o aluno usa "Upgrade" THEN o sistema SHALL abrir um modal com os cartões de `.specs/features/req-011a-modal-destravamento/captures/passaportes-cartoes.png`, com o título "Passaportes Anuais (Pacotes Completos)", sem a frase "Você também pode destravar qualquer produto individualmente dentro de cada aba", e com os Passaportes à venda lidos do servidor na abertura.
4. **CHECKOUT-10** WHERE o aluno não tem Passaporte ativo no concurso escolhido, the system SHALL mostrar no modal os 2 cartões, Passaporte Iniciante e Passaporte Avançado, com os textos e os botões "Assinar Passaporte Iniciante →" e "Assinar Passaporte Avançado →" da captura, copiados caractere por caractere, menos o preço.
5. **CHECKOUT-11** WHERE o aluno tem o Passaporte Iniciante ativo no concurso escolhido, the system SHALL mostrar no modal só o cartão do Passaporte Avançado, pelo preço cheio, e a frase "O upgrade com desconto proporcional aos dias restantes chega em breve.".
6. **CHECKOUT-12** WHERE o desconto do Pix do concurso é maior que 0, the system SHALL mostrar em cada cartão, no lugar do preço da captura, "R$ <preço do Pix> no Pix" em destaque e "ou R$ <preço cheio> no cartão, em até 12x" abaixo, com o preço do Pix calculado no servidor pela regra de PLANOS-03 (preço cheio R$ 1.260,00 e desconto de 10% dão "R$ 1.134,00 no Pix" e "ou R$ 1.260,00 no cartão, em até 12x").
7. **CHECKOUT-13** WHERE o desconto do Pix do concurso é 0, the system SHALL mostrar em cada cartão um só valor, "R$ <preço cheio> no Pix ou no cartão, em até 12x" (R$ 1.260,00 dá "R$ 1.260,00 no Pix ou no cartão, em até 12x").
8. **CHECKOUT-14** WHEN o Admin muda um preço cheio ou o desconto do Pix em `/admin/planos` THEN a próxima abertura do modal SHALL mostrar os valores novos.
9. **CHECKOUT-15** IF um Passaporte do concurso escolhido está sem preço cheio ou inativo THEN o modal SHALL não mostrar esse cartão; IF nenhum Passaporte que o aluno ainda não tem está à venda THEN o modal SHALL mostrar "Os planos deste concurso ainda não estão à venda." e nenhum cartão.
10. **CHECKOUT-16** The system SHALL não devolver na leitura dos planos do aluno, nem mostrar no modal, nenhum produto avulso, nenhum produto além dos 2 Passaportes e nenhum Passaporte que o aluno tem ativo no concurso escolhido.
11. **CHECKOUT-17** The system SHALL ler os planos e os preços do modal só do concurso escolhido gravado do aluno, sem aceitar concurso vindo da URL, do corpo ou de cabeçalho do pedido.
12. **CHECKOUT-18** WHEN o modal abre THEN o sistema SHALL gravar em `eventos_produto` uma linha `modal_destravamento_aberto` com o aluno, o concurso escolhido e o `ponto_bloqueio` `cabecalho_upgrade`, uma linha por abertura.
13. **CHECKOUT-19** IF gravar o evento da abertura falha THEN o modal SHALL abrir e mostrar os planos do mesmo jeito.
14. **CHECKOUT-20** WHILE os planos carregam the modal SHALL mostrar um esqueleto no lugar dos cartões; IF a leitura falha THEN o modal SHALL mostrar o `EstadoErro` com "Não foi possível carregar os planos." e "Tentar novamente", que lê os planos de novo.
15. **CHECKOUT-21** WHEN o aluno aperta Esc, usa o X ou clica fora do modal THEN o sistema SHALL fechar o modal; WHERE a janela tem menos de 768 px de largura, the modal SHALL mostrar os cartões um embaixo do outro e rolar.
16. **CHECKOUT-26** IF quem chama a leitura dos planos do aluno ou a gravação do concurso escolhido não tem sessão THEN o sistema SHALL responder 401; com sessão de Admin, SHALL responder 403, sem ler nem gravar nada.

**Independent Test**: Com o CACD a R$ 1.000,00 e R$ 1.260,00 e 10% de desconto, um aluno Free usa "Upgrade" e vê "R$ 900,00 no Pix" e "R$ 1.134,00 no Pix"; com o Iniciante ativo, vê só o Avançado e o aviso; com o Avançado, não vê o botão; cada abertura grava uma linha em `eventos_produto`.

---

### P3: Passo de aceite sem pagamento

**User Story**: Como aluno, quero ver as condições da licença e o aceite dos Termos ao escolher um Passaporte, para saber o que estou contratando antes do pagamento chegar.

**Why P3**: Adianta a tela de aceite da `011b` (Q2), sem gravar nem cobrar nada.

**Acceptance Criteria**:

1. **CHECKOUT-22** WHEN o aluno usa "Assinar Passaporte Iniciante →" ou "Assinar Passaporte Avançado →" THEN o sistema SHALL mostrar o passo de aceite de `.specs/features/req-011a-modal-destravamento/captures/aceite-desmarcado.png`, com o título "Passaporte Iniciante Anual" ou "Passaporte Avançado Anual", a linha de preço "R$ <preço do Pix> no Pix ou R$ <preço cheio> no cartão, em até 12x" (ou "R$ <preço cheio> no Pix ou no cartão, em até 12x" com desconto 0), a caixa só com "✓ Liberação imediata de 100% do acervo na sua conta" e "✓ Garantia integral de reembolso em até 7 dias corridos (Art. 49 do CDC) · Licença anual definitiva a partir do 8º dia", e o aceite desmarcado com o texto da captura e os links "Termos de Uso", "Política de Privacidade" e "Política de Reembolso" abrindo `/termos`, `/privacidade` e `/reembolso` numa aba nova.
2. **CHECKOUT-23** WHEN o aluno marca o aceite THEN o sistema SHALL mostrar a caixa marcada como em `.specs/features/req-011a-modal-destravamento/captures/aceite-marcado.png`, e "Prosseguir para pagamento →" SHALL continuar desabilitado, com o aviso "Pagamento disponível em breve", marcado ou não o aceite.
3. **CHECKOUT-24** WHEN o aluno usa "Continuar explorando grátis" THEN o sistema SHALL fechar o passo de aceite e o modal, deixando o aluno na página onde estava.
4. **CHECKOUT-25** The system SHALL não gravar nenhuma linha em `pagamentos`, `assinaturas`, `dados_fiscais_usuario` nem aceite de compra, e não chamar o Asaas, em nenhuma ação desta feature.

**Independent Test**: No modal, usar "Assinar Passaporte Avançado →", ver o título, o preço e as 2 linhas da caixa, marcar o aceite e ver "Prosseguir para pagamento →" ainda desabilitado com "Pagamento disponível em breve"; conferir na base que nada foi gravado em `pagamentos` nem em `assinaturas`.

---

## Differences from the source

| Source shows | Product shows | Confirmed |
| --- | --- | --- |
| Protótipo: os cartões dos Passaportes ficam na Tela Inicial, e o cabeçalho não tem botão "Upgrade" | Os cartões ficam num modal aberto pelo botão "Upgrade" do cabeçalho, que aparece só para quem não tem Passaporte ou tem o Iniciante | y - AD-021 |
| Protótipo: preço "12x R$ 89,90 ou R$ 1.000 no Pix" e "12x de R$ 114,90 no Cartão ou R$ 1.260 à vista no Pix" | "R$ <Pix> no Pix" e "ou R$ <cheio> no cartão, em até 12x", lidos do preço cheio e do desconto do Pix do concurso | y - AD-019 |
| Protótipo: frase "Você também pode destravar qualquer produto individualmente dentro de cada aba" | Sem a frase: os avulsos estão inativos | y - AD-019 |
| PRD REQ-011: o modal mostra o Módulo Avulso quando aberto dentro de um módulo | Nenhum avulso no modal | y - AD-019 |
| PRD REQ-011: oferta de Upgrade Proporcional ao assinante Iniciante | Só o Avançado, pelo preço cheio, com o aviso do upgrade proporcional | y - AD-021 |
| Protótipo: os 2 cartões para qualquer aluno | Só o Passaporte que o aluno ainda não tem | y - AD-021 |
| Protótipo: linha "✓ Nota fiscal eletrônica (NFS-e) automática" no aceite | Sem a linha até a `011d` | y - AD-021 |
| Protótipo: "Prosseguir para pagamento →" habilita ao marcar o aceite e aciona o checkout | Continua desabilitado, com "Pagamento disponível em breve", até a `011b` | y - AD-021 |
| PRD e protótipo: nenhuma escolha de concurso pelo aluno | Concurso escolhido no primeiro acesso, automático com um só concurso, em `/concurso` com mais de um | y - AD-021 |

## Sources

- `docs/engenharia/PRD_Kofi_CACD_v2.1.md` - REQ-011 (modal de destravamento, aceite jurídico), RN-029 e RN-030 (os 2 Passaportes liberam 100% das apostilas e questões), REQ-029 (matriz de acesso), REQ-025 (conversão por ponto de bloqueio), RN-022 (escopo por concurso)
- `docs/engenharia/dominio-kofi.md` - planos e produtos
- `docs/engenharia/roteiro-onda-1.md` - linha da `011a` e pergunta 13 (NFS-e)
- `docs/engenharia/04_Prototipo_Interativo_Kofi_CACD_ABRA_AQUI.html` - cartões "Passaportes Anuais (Pacotes Completos)" (linhas 956 a 993) e modal `chkModal` (linhas 1447 a 1466), exportados abaixo a 1440 x 900
- ![passaportes-cartoes](captures/passaportes-cartoes.png) - binding - os 2 cartões dos Passaportes, com textos e botões "Assinar"
- ![aceite-desmarcado](captures/aceite-desmarcado.png) - binding - o passo de aceite com a caixa desmarcada e "Prosseguir para pagamento →" desabilitado
- ![aceite-marcado](captures/aceite-marcado.png) - binding - o passo de aceite com a caixa marcada
- `.specs/STATE.md` - AD-019 (preço cheio e desconto do Pix, avulsos inativos) e AD-021 (concurso escolhido, botão "Upgrade", aceite sem pagamento)
- `.specs/features/req-023a-planos-e-precos/spec.md` - PLANOS-03 (cálculo do preço do Pix)
- `.specs/features/req-029-controle-acesso/spec.md` - licenças ativas por concurso
