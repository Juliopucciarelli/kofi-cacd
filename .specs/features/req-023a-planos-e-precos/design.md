# req-023a-planos-e-precos Design

**Spec**: `.specs/features/req-023a-planos-e-precos/spec.md`
**Status**: Draft
**Reviewed**: review.md

---

## Architecture Overview

Uma página do Admin, `/admin/planos` (o item "Planos e Vouchers" do menu já aponta para ela), com o seletor de concurso no topo e um formulário: "Preço cheio" de cada Passaporte e "Desconto do Pix (%)" do concurso. O preço do Pix aparece ao vivo, calculado no navegador pela mesma função pura do `core` que o checkout vai usar (`calcularPrecoPix`). A leitura e o salvamento rodam no servidor, por um serviço chamado pela página (leitura) e pela rota `PUT /api/v1/admin/planos` (salvamento).

O salvamento é uma transação só: trava a linha do concurso, compara cada valor com o gravado, grava só o que mudou e escreve uma linha de auditoria por valor mudado. A trava faz dois salvamentos do mesmo concurso entrarem em fila, então o último vence e a auditoria dele tem como valor anterior o do primeiro (PLANOS-12).

Uma migration tira da base o que a AD-019 aposentou (3 colunas de `planos_precos` e a tabela `parcelamento_acrescimos`), cria o desconto do Pix em `concursos` e desativa os avulsos.

```mermaid
sequenceDiagram
  participant A as Admin (TelaPlanos)
  participant P as page.tsx (servidor)
  participant R as PUT /api/v1/admin/planos
  participant S as servidor/planos/precos.ts
  participant D as db/consultas/planos.ts
  P->>S: lerPrecosDoAdmin(concurso da URL)
  S->>D: lerPrecos(concursoId)
  D-->>P: 2 Passaportes (preço ou vazio) + desconto
  A->>A: digita; Pix = calcularPrecoPix (core), ao vivo
  A->>R: { concursoId, precos, descontoPixPontosBase }
  R->>S: salvarPrecosDoAdmin(pedido, ator)
  S->>D: salvarPrecos (transação)
  D->>D: SELECT concurso FOR UPDATE
  D->>D: por valor: igual → nada; mudou → UPDATE/INSERT + auditoria
  D-->>A: PrecosRes atualizado → "Preços salvos."
```

---

## Code Reuse Analysis

### Existing Components to Leverage

| Component | Location | How to Use |
| --- | --- | --- |
| `rotaAdmin` | `apps/web/servidor/rotas/rota.ts` | A rota `PUT` (401, 403, entrada pelo contrato, 400 `entrada_invalida` com os campos) (PLANOS-06, PLANOS-07, PLANOS-13) |
| `escolherConcurso`, `garantirConcurso` | `apps/web/servidor/importacao/concursos.ts` | O concurso da URL, senão o CACD; o salvamento recusa concurso que não existe |
| `SeletorConcurso` | `apps/web/app/admin/(painel)/_importacao/seletor-concurso.tsx` | O campo "Concurso" do topo, com `rotaPagina="/admin/planos"` e `key={concursoId}` |
| `registrarAuditoria` | `packages/db/src/consultas/auditoria.ts` | Na mesma transação do salvamento (PLANOS-08); `RegistroAuditoria.entidade` (`auditoria.ts:9`) ganha `'planos_precos' \| 'concursos'` |
| `rotuloDaAcao` | `packages/core/src/auditoria/acoes.ts` | Ganha `planos.preco_alterado` → "Preço do plano alterado" e `concursos.desconto_pix_alterado` → "Desconto do Pix alterado" |
| `alvoDe` da tela de auditoria | `apps/web/servidor/admins/listar-auditoria.ts:25` | Já mostra o `codigo` gravado em `antes`/`depois`: o preço grava o `produto_codigo`, o desconto grava a sigla do concurso |
| `Formulario`, `CabecalhoPagina`, `useFeedback`, `SUCESSOS` | `packages/ui` | O formulário, o título e o "Preços salvos." |
| `MolduraCampo` | `packages/ui/src/primitivos/moldura-campo.tsx` | Rótulo e erro dos 2 campos novos |
| `apiCliente` e o padrão de envio do `FormularioApostila` | `apps/web/cliente/`, `conteudos/formulario-apostila.tsx` | `PUT` com spinner, sucesso no toast e erro pelo `feedback.erro` |
| `PRECOS_CACD` e `semear` | `packages/db/src/seed/` | A carga inicial perde as 3 colunas e ganha `ativo` por produto |

### Integration Points

| System | Integration Method |
| --- | --- |
| `planos_precos` | Lê e grava só `preco_vista_centavos` dos códigos `PASSAPORTE_INICIANTE` e `PASSAPORTE_AVANCADO`; cria a linha com um `INSERT` simples, já que a trava do concurso põe em fila quem cria o mesmo plano, e `uq_planos_concurso_codigo` segura o resto (PLANOS-17; decidido na S5) |
| `concursos` | Coluna nova `desconto_pix_pontos_base`; a linha do concurso é a trava do salvamento |
| `pagamentos`, `assinaturas` | Nenhuma escrita: `assinaturas.plano_preco_id` aponta para a linha, que só muda o preço; cada pagamento guarda os próprios valores (PLANOS-10) |
| Features seguintes (`011a`, `011b`, `011c`, `023b`, `030`) | Leem o preço cheio de `planos_precos.preco_vista_centavos` e o Pix por `calcularPrecoPix(preço, concursos.desconto_pix_pontos_base)` |

---

## Components

### `calcularPrecoPix` e `formatarMoeda` (packages/core)

- **Purpose**: o preço do Pix (PLANOS-03) e o "R$ 1.000,59" da tela.
- **Location**: `packages/core/src/planos/preco-pix.ts`; `packages/core/src/formatacao/moeda.ts`.
- **Interfaces**:
  - `calcularPrecoPix(precoCentavos: number, descontoPontosBase: number): number` - só inteiros: `Math.floor((precoCentavos * (10000 - descontoPontosBase) + 5000) / 10000)`. Com preço até 10.000.000 centavos o produto fica abaixo de 2^53.
  - `formatarMoeda(centavos: number): string` - `Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })`.
- **Dependencies**: nenhuma.

### Contratos (packages/contracts/src/planos.ts)

- `CODIGOS_PASSAPORTE = ['PASSAPORTE_INICIANTE', 'PASSAPORTE_AVANCADO']`.
- `PrecoCentavos = z.number().int().min(1).max(10_000_000)` com a mensagem "Informe um preço entre R$ 0,01 e R$ 100.000,00." (PLANOS-06).
- `DescontoPixPontosBase = z.number().int().min(0).max(5000)` com a mensagem "Informe um desconto entre 0% e 50%, com até 2 casas decimais." (PLANOS-07). O desconto trafega em pontos-base inteiros (7,25% = 725), então "mais de 2 casas" chega como número não inteiro e é recusado pelo `int()`.
- `SalvarPrecosReq = { concursoId: uuid, precoIniciante?: PrecoCentavos | null, precoAvancado?: PrecoCentavos | null, descontoPixPontosBase?: DescontoPixPontosBase }`, plano, com os mesmos nomes dos campos do formulário (`CAMPO_DO_PASSAPORTE` liga cada código ao campo): o erro de cada campo é lido pelo nome plano (`useErroDoCampo`), decidido na S2. Chave ausente = campo que o Admin não alterou: o servidor não lê nem grava esse valor (PLANOS-19); `null` = campo esvaziado pelo Admin.
- `PrecosRes = { concurso: { id, nome }, planos: { codigo, nome, precoCentavos: number | null }[], descontoPixPontosBase }`.

### Consultas (packages/db/src/consultas/planos.ts)

- `lerPrecos(concursoId): Promise<PrecosRes | null>` - o concurso, o desconto dele e os 2 Passaportes (os que não existem saem com `precoCentavos: null`); `null` se o concurso não existe.
- `salvarPrecos(dados: SalvarPrecosReq, ator): Promise<void>` - a transação:
  1. `SELECT ... FROM concursos WHERE id = $1 FOR UPDATE`; sem linha, `nao_encontrado`.
  2. Lê os 2 Passaportes do concurso.
  3. Para cada código presente no pedido (o ausente é pulado, PLANOS-19): `null` com linha existente → `ErroDominio('entrada_invalida')` antes de qualquer escrita (PLANOS-06); `null` sem linha → nada (PLANOS-11); igual ao gravado → nada (PLANOS-09); diferente → `UPDATE preco_vista_centavos, updated_at` ou `INSERT` com nome, `tipo_produto = 'passaporte'`, 365 dias e ativo (PLANOS-17), e auditoria `planos.preco_alterado`, entidade `planos_precos`, `antes` `{ codigo, concurso, preco_vista_centavos }` ou `null`, `depois` igual com o valor novo.
  4. Desconto presente no pedido e diferente → `UPDATE concursos SET desconto_pix_pontos_base` e auditoria `concursos.desconto_pix_alterado`, entidade `concursos`, `antes`/`depois` `{ codigo: sigla, desconto_pix_pontos_base }` (PLANOS-05, PLANOS-08).
- A verificação de vazio corre para os 2 códigos antes da primeira escrita, então um envio recusado não grava nada (PLANOS-06).
- Os nomes do plano criado ficam em `NOMES_PASSAPORTE` no mesmo arquivo, iguais aos de `PRECOS_CACD`.

### Serviço (apps/web/servidor/planos/precos.ts)

- `lerPrecosDoAdmin(concursoPedido?: string): Promise<{ concursos, precos: PrecosRes }>` - `escolherConcurso` e `lerPrecos`; usado pela página.
- `salvarPrecosDoAdmin(pedido: SalvarPrecosReq, ator: Ator): Promise<PrecosRes>` - `salvarPrecos` e devolve `lerPrecos` do concurso. `Ator = { id: string; ip: string | null }`, o mesmo de `servidor/conteudos/apostilas.ts:10`.
- `lerPrecosPorConcurso(concursoId: string): Promise<PrecosRes>` - `lerPrecos`; `null` vira `ErroDominio('nao_encontrado')` (404), nunca o `parse(null)` da saída.

### Rota (apps/web/app/api/v1/admin/planos/route.ts)

- `PUT`: `rotaAdmin({ entrada: SalvarPrecosReq, saida: PrecosRes, executar: ({ entrada, sessao, ip }) => salvarPrecosDoAdmin(entrada, { id: sessao.usuarioId, ip }) })`.
- `GET`: `rotaAdmin({ entrada: LerPrecosReq, saida: PrecosRes, executar: ({ entrada }) => lerPrecosPorConcurso(entrada.concursoId) })`, com `LerPrecosReq = { concursoId: z.uuid() }` em `contracts/planos.ts`; prova a leitura de PLANOS-13 sem passar pela página e serve a `011a`.

### Campos de número (packages/ui)

- `CampoMoeda({ nome, rotulo })` - `NumericFormat` do `react-number-format` (`bibliotecas.md`: a biblioteca das máscaras): `R$ `, milhar `.`, decimal `,`, 2 casas fixas; guarda centavos inteiros no formulário, ou `null` vazio (front-formularios-e-buscas.md §1, "Campos com máscara").
- `CampoPercentual({ nome, rotulo })` - o mesmo `NumericFormat` com até 2 casas e o sufixo ` %`; guarda pontos-base inteiros.
- Os dois usam um primitivo comum, `CampoNumeroFormatado`, com `Controller` do react-hook-form e `MolduraCampo`, para não duplicar a ligação com o formulário.

### Tela (apps/web/app/admin/(painel)/planos/)

- `page.tsx` (servidor): `lerPrecosDoAdmin(searchParams.concurso)` e a `TelaPlanos`.
- `tela-planos.tsx` (navegador): `CabecalhoPagina` "Planos e Vouchers", o `SeletorConcurso` e o `FormularioPrecos` com `key={concursoId}`.
- `formulario-precos.tsx`: `useForm` com `zodResolver` de um schema do formulário que estende `SalvarPrecosReq` com uma regra a mais: o campo que veio preenchido não pode ficar vazio (a mesma mensagem da PLANOS-06; o servidor confere de novo). Um `CampoMoeda` por Passaporte, o `CampoPercentual`, e ao lado de cada Passaporte "Pix: R$ …" com `useWatch` e `calcularPrecoPix` (PLANOS-02); sem preço, não mostra o Pix. "Salvar" envia o `PUT` só com os campos em `formState.dirtyFields` (PLANOS-19; sem nenhum, não chama a rota e mostra "Preços salvos."); sucesso → `feedback.sucesso(SUCESSOS.precos_salvos)` ("Preços salvos.") e `reset` com o `PrecosRes` devolvido.

---

## Data Models

Migration `10_planos_precos_onda1` (aplicada nas bases `kofi` e de teste):

```sql
ALTER TABLE planos_precos
  DROP COLUMN preco_12x_fixo_centavos,
  DROP COLUMN preco_cartao_fixo_centavos,
  DROP COLUMN parcelas_max,
  ADD CONSTRAINT planos_precos_preco_vista_maximo_check CHECK (preco_vista_centavos <= 10000000);
DROP TABLE parcelamento_acrescimos;
ALTER TABLE concursos
  ADD COLUMN desconto_pix_pontos_base smallint NOT NULL DEFAULT 0,
  ADD CONSTRAINT concursos_desconto_pix_check CHECK (desconto_pix_pontos_base BETWEEN 0 AND 5000);
UPDATE planos_precos SET ativo = false, updated_at = now() WHERE tipo_produto <> 'passaporte';
```

- `schema.prisma` segue: sai o model `parcelamento_acrescimos` e os 3 campos; `concursos` ganha `desconto_pix_pontos_base Int @default(0) @db.SmallInt`.
- Carga inicial (`seed/dados.ts`): `Preco` perde os 3 campos e ganha `ativo` (Passaportes `true`, avulsos `false`); `semear.ts` grava o `ativo` de cada produto.
- O CACD já tem R$ 1.000,00 e R$ 1.260,00 em `preco_vista_centavos`, e a coluna nova nasce 0 (PLANOS-16).

---

## Error Handling

- Ordem do salvamento: contrato (`rotaAdmin`, 400 com os campos) → concurso existe (404) → trava → vazio em plano existente (400, nada gravado) → escritas e auditoria. Qualquer erro depois da trava desfaz a transação inteira.
- Erro do servidor no envio: `feedback.erro` com a mensagem do código; com `campos`, o erro vai ao campo pelo padrão do formulário (front-formularios-e-buscas.md §1).

---

## Must never

| # | Mechanism |
| --- | --- |
| N1 | `salvarPrecos` grava a auditoria na mesma transação de cada escrita, pela `registrarAuditoria`; não existe outro caminho de escrita de preço ou desconto. Teste de integração confere uma linha por valor mudado, com ator, antes e depois (PLANOS-08) |
| N2 | `salvarPrecos` só escreve em `planos_precos` (o preço) e `concursos` (o desconto); `pagamentos` guarda os próprios valores. Teste de integração grava uma assinatura e um pagamento, salva preço novo e confere as duas linhas iguais (PLANOS-10) |
| N3 | Três camadas: o contrato (`int`, 1 a 10.000.000; 0 a 5.000), conferido pelo `rotaAdmin`; os `CHECK` da base (`preco_vista_centavos > 0` e `<= 10000000`, desconto entre 0 e 5.000); e `calcularPrecoPix`, que com essas faixas fica entre 1 e o preço cheio. Testes de rota com cada valor fora (PLANOS-06, PLANOS-07) e teste do core nas bordas (PLANOS-03) |
| N4 | Leitura e salvamento só pelo `rotaAdmin` (sem sessão 401, aluno 403, antes do serviço) e a página pelo layout do Admin. Teste de rota com as duas sessões, nos dois métodos (PLANOS-13) |

---

## Risks & Concerns

| Concern | Location (file:line) | Impact | Mitigation |
| --- | --- | --- | --- |
| `react-number-format` não está instalado | `bibliotecas.md:31` | Dependência nova | É a biblioteca da lista do projeto para máscaras; instala com o `minimumReleaseAge` do pnpm, sem atalho |
| Migration remove colunas e tabela com dados na `kofi` | `packages/db/prisma/migrations/0_init/migration.sql:1059`, `:1113` | Os valores de 12x e de cartão somem | Decisão do dono (Q13, Q14); nenhum código lê as colunas (busca feita), e a tabela está vazia |
| O `SeletorConcurso` mora em `_importacao` | `_importacao/seletor-concurso.tsx` | Uma página que não importa nada depende da pasta da importação | Ele não conhece a importação (só troca a URL); o comentário do arquivo passa a dizer "páginas do Admin por concurso". Mover de pasta fica para quando a terceira página precisar |
| Teste antigo confere as colunas que saem | `packages/db/src/seed/semear.integration.test.ts:48` | Não compila sem elas | Ajuste autorizado (Q15): troca as 3 colunas por `ativo`, mantém as outras asserções |
| `lerConfiguracao` guarda 60 s em memória | `packages/db/src/consultas/configuracoes.ts:4` | Se o desconto fosse para `configuracoes`, a tela e o checkout veriam o valor antigo por até 60 s | O desconto vai para uma coluna de `concursos`, lida sem cache |
| PRD e protótipo ainda dizem "12x de R$ 89,90" e avulsos | `PRD_Kofi_CACD_v2.1.md:57-75`, protótipo | Quem ler a PRD constrói a regra antiga | AD-019 registra a troca e cita as features afetadas |

---

## Tech Decisions

| Decision | Choice | Rationale |
| --- | --- | --- |
| Onde fica o desconto do Pix | Coluna `concursos.desconto_pix_pontos_base` | É um valor por concurso (Q11) com faixa fixa: a coluna ganha `CHECK`, tipo inteiro e leitura sem o cache de `configuracoes`, e a linha do concurso já é a trava do salvamento |
| Unidade do desconto | Pontos-base inteiros (7,25% = 725) | Conta só com inteiros, sem erro de ponto flutuante no dinheiro; "até 2 casas decimais" vira "inteiro" |
| Corrida entre dois salvamentos | `FOR UPDATE` na linha do concurso | Q4 pede "último vence"; a trava garante que o valor anterior da auditoria é o do salvamento anterior (PLANOS-12) e que o `INSERT` do plano novo não corre em dobro |
| Título da página | "Planos e Vouchers", o mesmo do menu | Os vouchers da `023b` entram na mesma página |
| Rota `GET` | Incluída | Prova a leitura de PLANOS-13 sem passar pela página e serve a `011a` |
