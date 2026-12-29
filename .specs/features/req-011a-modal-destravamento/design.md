# req-011a-modal-destravamento Design

**Spec**: `.specs/features/req-011a-modal-destravamento/spec.md`
**Status**: Approved (o dono delegou as decisões da 011a à opção recomendada: "qualquer outra decisão que surgir da 011a você pode seguir com o recomendado")

---

## Architecture Overview

Duas peças, as duas com a regra no servidor:

1. **Concurso escolhido.** O layout da área do aluno, depois de `acessoDaArea`, chama `garantirConcursoEscolhido`. Com concurso gravado, segue; sem ele e com um só concurso ativo, grava e segue; senão, redireciona a `/concurso`. A página `/concurso` fica fora do grupo `(aluno)` (não herda o layout que redireciona para ela) e grava a escolha por `POST /api/v1/concurso`.
2. **Modal de destravamento.** O layout decide no servidor se o botão "Upgrade" aparece. O botão abre o `ModalDestravamento`, que na abertura faz `POST /api/v1/destravamento/aberturas` com o ponto de bloqueio. O serviço grava o evento, lê as licenças e os Passaportes do concurso escolhido e devolve a oferta pronta, com o preço do Pix já calculado. O passo de aceite troca o conteúdo do mesmo modal (nunca modal sobre modal).

```mermaid
sequenceDiagram
    participant N as Navegador
    participant L as Layout (aluno)
    participant S as servidor/concurso
    participant B as Postgres
    N->>L: GET /inicio
    L->>S: garantirConcursoEscolhido(usuarioId)
    S->>B: lerConcursoEscolhido
    alt já escolhido
        S-->>L: escolhido(concursoId)
    else sem escolha e 1 concurso ativo
        S->>B: gravarConcursoEscolhido (só se nulo)
        S-->>L: escolhido(concursoId)
    else 0 ou 2+ ativos
        S-->>L: escolher
        L-->>N: redirect /concurso
    end
    L->>B: licenças ativas no concurso
    L-->>N: casca com ou sem "Upgrade"
```

```mermaid
sequenceDiagram
    participant M as ModalDestravamento
    participant R as POST /api/v1/destravamento/aberturas
    participant O as servidor/destravamento
    participant C as core/planos
    participant B as Postgres
    M->>R: { pontoBloqueio: cabecalho_upgrade }
    R->>O: abrirModalDestravamento
    O->>B: concurso escolhido do aluno
    O->>B: eventos_produto (falha engolida)
    O->>B: licenças ativas + Passaportes e desconto do concurso
    O->>C: passaporteAtivo, montarOferta
    O-->>M: { passaportes[{codigo, precoCentavos, precoPixCentavos}], avisoUpgradeProporcional }
    M->>M: cartões → "Assinar" → passo de aceite (mesmo modal)
```

---

## Code Reuse Analysis

### Existing Components to Leverage

| Component | Location | How to Use |
| --- | --- | --- |
| `acessoDaArea` | `apps/web/servidor/acesso/decidir-acesso-pagina.ts` | Primeira checagem do layout do aluno e da página `/concurso` (sessão e papel) |
| `rotaAluno` | `apps/web/servidor/rotas/rota.ts` | As 2 rotas novas: 401 sem sessão, 403 (`sem_permissao`) com sessão de Admin (CHECKOUT-26) |
| `registrarEvento` | `apps/web/servidor/eventos/registrar-evento.ts` | Grava `modal_destravamento_aberto`; já engole a falha e manda ao Sentry (CHECKOUT-19) |
| `listarLicencasAtivas` | `packages/db/src/consultas/acesso.ts` | Licenças do aluno no concurso escolhido, com a vigência da `029` |
| `calcularPrecoPix` | `packages/core/src/planos/preco-pix.ts` | Preço do Pix pela regra de PLANOS-03 (CHECKOUT-12) |
| `formatarMoeda` | `packages/core/src/formatacao/moeda.ts` | "R$ 1.134,00" nos textos de preço |
| `Modal` (`tamanho="lg"`) | `packages/ui/src/componentes/modal.tsx` | O modal de destravamento, 720px como manda `front-componentes-e-layout.md` §5; já fecha por X, Esc e clique fora e vira tela toda abaixo de `md` (CHECKOUT-21) |
| `EstadoErro`, `Botao`, `useFeedback`, `mensagemDoErro` | `packages/ui` | Falha da leitura (CHECKOUT-20), botões, erro da gravação do concurso |
| `apiCliente` + TanStack Query (`useMutation`) | `apps/web/cliente/` | Chamadas do modal e da página `/concurso` |
| `CascaAplicacao` | `packages/ui/src/componentes/casca/casca-aplicacao.tsx` | Ganha a prop `acaoTopo`, desenhada no canto direito da barra superior antes da conta |
| `lerPrecos` (padrão) | `packages/db/src/consultas/planos.ts` | A consulta nova dos Passaportes à venda segue a mesma leitura de `planos_precos` + `concursos.desconto_pix_pontos_base`; a parte comum vira uma função privada para não clonar |

### Integration Points

| System | Integration Method |
| --- | --- |
| `usuarios` | Coluna nova `concurso_escolhido_id` (migration `11_concurso_escolhido`, nas bases `kofi` e de teste) |
| `eventos_produto` | Nome novo `modal_destravamento_aberto` em `EVENTOS_PRODUTO`; `ponto_bloqueio` = o ponto recebido |
| `planos_precos`, `concursos`, `assinaturas` | Só leitura |
| Proxy | `/concurso` não é rota pública: `areaDoCaminho` já a trata como área do aluno, sem mudança |

---

## Components

### Contrato (`packages/contracts/src/destravamento.ts`, novo)

- `EscolherConcursoReq = { concursoId: z.uuid() }`, `ConcursoEscolhidoRes = { concursoId: z.uuid() }`.
- `PONTOS_BLOQUEIO_MODAL = ['cabecalho_upgrade'] as const`; as features de item trancado acrescentam os seus.
- `AbrirModalReq = { pontoBloqueio: z.enum(PONTOS_BLOQUEIO_MODAL) }`.
- `OfertaRes = { passaportes: { codigo: z.enum(CODIGOS_PASSAPORTE), precoCentavos: int, precoPixCentavos: int }[], avisoUpgradeProporcional: boolean }`.
- `eventos.ts`: `EVENTOS_PRODUTO` ganha `'modal_destravamento_aberto'`.

### Erro (`packages/core/src/erros.ts`)

- `concurso_ja_escolhido`: 409, "Você já escolheu seu concurso." (CHECKOUT-06).

### Regras puras (`packages/core/src/planos/oferta.ts`, novo)

- `passaporteAtivo(produtos: { codigo: string }[]): CodigoPassaporteCore | null` - o maior Passaporte entre as licenças (Avançado vence Iniciante); avulsos não contam.
- `mostrarUpgrade(ativo): boolean` - verdadeiro para `null` e Iniciante (CHECKOUT-07, CHECKOUT-08).
- `montarOferta({ ativo, planos: { codigo, precoCentavos: number | null, ativo: boolean }[], descontoPontosBase })` - Avançado ativo → nenhum; Iniciante → só o Avançado e `avisoUpgradeProporcional: true`; sem Passaporte → os 2; tira o inativo e o sem preço; ordem Iniciante, Avançado; `precoPixCentavos` por `calcularPrecoPix` (CHECKOUT-10, CHECKOUT-11, CHECKOUT-15, CHECKOUT-16).
- `textoDoPreco({ precoCentavos, precoPixCentavos }, formato: 'cartao' | 'linha')` em `planos/texto-preco.ts` - os textos de CHECKOUT-12, CHECKOUT-13 e da linha de CHECKOUT-22; Pix igual ao cheio dá o valor único.
- Os códigos ficam como literais no core (o core não importa `contracts`, como já faz `pode-acessar.ts`).

### Consultas (`packages/db/src/consultas/`)

- `concurso-do-aluno.ts` (novo):
  - `lerConcursoEscolhido(usuarioId): Promise<string | null>`.
  - `listarConcursosAtivos(): Promise<{ id; nome }[]>` - status `ativo`, ordem `localeCompare(..., 'pt-BR')` (Q13, CHECKOUT-02).
  - `gravarConcursoEscolhido(usuarioId, concursoId): Promise<boolean>` - `UPDATE usuarios SET concurso_escolhido_id = $c WHERE id = $u AND concurso_escolhido_id IS NULL`; `false` quando já havia escolha. A gravação é de mão única: nenhuma função zera ou troca a coluna (N4).
- `planos.ts`: `lerPassaportesAVenda(concursoId)` → `{ descontoPixPontosBase, planos: { codigo, precoCentavos, ativo }[] } | null`, lida a cada chamada, sem cache (CHECKOUT-14). Só lê os códigos de `CODIGOS_PASSAPORTE` (N3).

### Serviços (`apps/web/servidor/`)

- `concurso/concurso-do-aluno.ts`:
  - `garantirConcursoEscolhido(usuarioId)` → `{ tipo: 'escolhido'; concursoId } | { tipo: 'escolher' }` (CHECKOUT-01, CHECKOUT-02, CHECKOUT-04). Na corrida de duas abas, o `UPDATE ... IS NULL` grava uma vez e a segunda relê o gravado.
  - `gravarEscolhaDoConcurso(usuarioId, concursoId)` - concurso fora de `listarConcursosAtivos` → `entrada_invalida`; `gravarConcursoEscolhido` falso → `concurso_ja_escolhido` (CHECKOUT-03, CHECKOUT-06).
  - `listarConcursosParaEscolha()` - repassa `listarConcursosAtivos`.
- `destravamento/oferta.ts`:
  - `abrirModalDestravamento({ usuarioId, pontoBloqueio, agora? })` - concurso escolhido (sem ele: `nao_encontrado`) → `registrarEvento` → `listarLicencasAtivas` + `lerPassaportesAVenda` → `montarOferta` (CHECKOUT-09 a CHECKOUT-18).
  - `lerBotaoUpgrade(usuarioId, concursoId)` → `boolean`, para o layout (CHECKOUT-07, CHECKOUT-08).

### Rotas

- `apps/web/app/api/v1/concurso/route.ts` - `POST`, `rotaAluno`, `EscolherConcursoReq` → `ConcursoEscolhidoRes`.
- `apps/web/app/api/v1/destravamento/aberturas/route.ts` - `POST`, `rotaAluno`, `AbrirModalReq` → `OfertaRes`. É `POST` porque cada chamada grava um evento: um refetch de foco nunca conta abertura (CHECKOUT-18). Nenhuma das duas lê concurso da URL ou do corpo para a oferta (CHECKOUT-17).

### Telas

- `apps/web/app/(aluno)/layout.tsx` - depois de `acessoDaArea`: `garantirConcursoEscolhido` (`redirect('/concurso')` quando `escolher`) e `lerBotaoUpgrade`; passa `mostrarUpgrade` à `CascaAluno`.
- `CascaAluno` → `acaoTopo={mostrarUpgrade ? <BotaoUpgrade /> : undefined}`; `CascaAplicacao` ganha a prop `acaoTopo?: ReactNode` (registrada em `front-componentes-e-layout.md`, cópia em `.agents`, depois `node scripts/sync-skills.mjs`).
- `apps/web/app/(aluno)/_destravamento/`:
  - `botao-upgrade.tsx` - `Botao` "Upgrade" que abre o modal com `pontoBloqueio="cabecalho_upgrade"`.
  - `modal-destravamento.tsx` - `Modal tamanho="lg"`; ao abrir, `useMutation` → `POST aberturas`; pendente → esqueleto de 2 cartões; erro → `EstadoErro` "Não foi possível carregar os planos." com nova chamada; sucesso → passo `planos` ou `aceite`. O título é "Passaportes Anuais (Pacotes Completos)" ou o nome do Passaporte escolhido. Fechar volta ao passo `planos`.
  - `cartao-passaporte.tsx` - um cartão da captura: kicker, nome, preço por `textoDoPreco(..., 'cartao')`, lista e botão, com os textos literais em `textos.ts`. Em `md`+ os 2 cartões lado a lado; abaixo, um embaixo do outro.
  - `passo-aceite.tsx` - kicker "Assinatura segura · Pix ou Cartão (Asaas)", linha de preço, as 2 linhas da caixa, a caixa de marcar com os 3 links (`target="_blank"`, `rel="noopener"`), "Continuar explorando grátis" (fecha o modal) e "Prosseguir para pagamento →" sempre `disabled`, com "Pagamento disponível em breve" ligado por `aria-describedby` (CHECKOUT-22 a CHECKOUT-24).
- `apps/web/app/(escolha)/concurso/page.tsx` - Server Component: `acessoDaArea('aluno')`; `garantirConcursoEscolhido` → `escolhido` vai a `/inicio` (cobre também o caso de um só ativo); senão lista `listarConcursosParaEscolha`. `lista-concursos.tsx` (cliente): um `Botao` por concurso; `POST /api/v1/concurso` e `router.replace('/inicio')`; erro em toast por `mensagemDoErro`; vazio → `EstadoVazio` "Nenhum concurso disponível no momento.". A página tem só o logo no topo, sem a casca.

---

## Data Models

```prisma
model usuarios {
  // ...
  concurso_escolhido_id String?    @db.Uuid
  concursos             concursos? @relation("usuarios_concurso_escolhido", fields: [concurso_escolhido_id], references: [id], onUpdate: NoAction)
}
model concursos {
  // ...
  usuarios_que_escolheram usuarios[] @relation("usuarios_concurso_escolhido")
}
```

Migration `11_concurso_escolhido`: `ALTER TABLE usuarios ADD COLUMN concurso_escolhido_id uuid REFERENCES concursos(id);` Nenhum valor existente muda; os alunos já cadastrados ganham o concurso no próximo acesso (Assumptions). Roda na `kofi` com o `migrate deploy` e na de teste pelo `globalSetup`.

---

## Error Handling

- `gravarEscolhaDoConcurso` confere o concurso ativo antes de escrever; a única escrita é o `UPDATE` condicional, então nenhuma recusa deixa meia gravação.
- `abrirModalDestravamento` grava o evento antes de ler os planos: a abertura conta mesmo que a leitura falhe; o modal mostra o `EstadoErro` e "Tentar novamente" faz uma nova abertura.
- No layout, uma falha de `lerBotaoUpgrade` não derruba a página: o botão some e o erro vai ao Sentry (o aluno ainda estuda).

---

## Must never

| # | Mechanism |
| --- | --- |
| N1 | O preço do Pix é calculado só no servidor (`montarOferta` com `calcularPrecoPix`) a partir de `lerPassaportesAVenda`, lido a cada abertura por `POST` (nunca em cache do TanStack Query: a mutação não guarda resultado entre aberturas); o navegador só formata os centavos recebidos. Teste de integração muda o preço pelo serviço do Admin e reabre. |
| N2 | Nenhum arquivo da feature importa consulta de `pagamentos`, `assinaturas` (escrita), dados fiscais ou `@kofi/integracoes/asaas`; "Prosseguir para pagamento →" é `disabled` fixo, sem `onClick`. Teste de integração conta essas tabelas antes e depois das ações (CHECKOUT-25); teste de componente confere o botão desabilitado com o aceite marcado (CHECKOUT-23). |
| N3 | `montarOferta` (core, testado por ramo) tira o Passaporte ativo, o inativo e o sem preço; `lerPassaportesAVenda` só lê os 2 códigos de `CODIGOS_PASSAPORTE`; o `OfertaRes` só aceita esses códigos e o `saida.parse` da rota corta o resto; o botão depende de `mostrarUpgrade` decidido no layout. |
| N4 | A oferta lê só `usuarios.concurso_escolhido_id` (o `AbrirModalReq` não tem campo de concurso); a gravação é o `UPDATE ... WHERE concurso_escolhido_id IS NULL`, e não existe função que troque ou zere a coluna. |

---

## Risks & Concerns

| Concern | Location (file:line) | Impact | Mitigation |
| --- | --- | --- | --- |
| O layout do aluno passa a consultar o banco 2 vezes a mais por página | `apps/web/app/(aluno)/layout.tsx:9` | Latência em toda página do aluno | São leituras por chave primária e índice (`idx_assinaturas_usuario_ativas`); cabe no p95 de 500 ms (NFR-002) |
| `listarConcursos` do Admin ordena por status e nome; a lista do aluno precisa só dos ativos | `packages/db/src/consultas/raiox.ts:183` | Duas funções parecidas | Finalidades diferentes (Admin vê rascunho); a nova filtra no banco e não duplica a ordenação do Admin |
| O seed tem o TJSP em rascunho | `packages/db/src/seed/dados.ts:17` | Contar todos os concursos mandaria todo aluno a `/concurso` | Q13: só concursos ativos contam |
| Testes antigos de páginas do aluno não gravam concurso | `apps/web/app/acesso.integration.test.tsx`, `apps/web/app/(aluno)/_casca/casca-aluno.test.tsx` | Podem passar a ver o redirect ou a prop nova | Na base de teste o CACD é o único ativo, então o layout grava sozinho e segue; se um teste quebrar, a slice para e pergunta antes de mudá-lo |

---

## Tech Decisions (only non-obvious ones)

| Decision | Choice | Rationale |
| --- | --- | --- |
| Rota da abertura | `POST /api/v1/destravamento/aberturas` | Cada chamada grava um evento; `GET` com efeito contaria refetch |
| Onde mora a escolha | `usuarios.concurso_escolhido_id`, gravação única | A PRD não tem a coluna; uma coluna basta enquanto não há troca (AD-021) |
| `/concurso` fora de `(aluno)` | Grupo `(escolha)` com o próprio guard | O layout do aluno redireciona para ela; dentro do grupo, entraria em laço |
| Passo de aceite | Mesmo `Modal`, conteúdo trocado | "Nunca modal sobre modal" (`front-componentes-e-layout.md` §5) |
| Textos de preço | `textoDoPreco` no core | É uma regra que muda o que o aluno vê (valor único com desconto 0) e precisa de teste |
