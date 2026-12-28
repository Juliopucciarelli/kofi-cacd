# req-019d-admin-importacao-modal-e-filtros Design

**Spec**: `.specs/features/req-019d-admin-importacao-modal-e-filtros/spec.md`
**Status**: Draft
**Reviewed**: review.md

---

## Architecture Overview

As três páginas de importação do Admin passam a ter a mesma forma: cabeçalho com "Importar" (e, em Conteúdos, "Nova apostila"), o seletor do concurso no topo, a faixa da última importação e o conteúdo principal (lista ou totais). O importador e o acompanhamento completo, que hoje são a `TelaImportacao` na página, vão para dentro de um `ModalImportacao` comum, em `apps/web/app/admin/(painel)/_importacao/`. A regra da importação (prévia, confirmação, job, pacotes) não muda: as mesmas rotas e os mesmos componentes rodam dentro do modal.

A faixa e o acompanhamento do modal leem a mesma consulta do TanStack Query (`chaveDaUltimaImportacao`), então um só intervalo de 2 s relê a última importação, com o modal aberto ou fechado. Quem recarrega a página ao fim da importação é a faixa, que está sempre montada (ADMIMP-06, ADMIMP-09).

A busca de subtópicos e o filtro por frente rodam no servidor (regra 2 do Kofi): uma rota nova para a autossugestão, e um filtro novo em `listarApostilas`.

```mermaid
flowchart TD
  P[page.tsx do servidor] --> S[SeletorConcurso]
  P --> F[FaixaUltimaImportacao]
  P --> C[Lista ou Totais]
  P --> M[ModalImportacao + botão Importar]
  M --> T[TelaImportacao: Acompanhamento + Importador]
  F -- useUltimaImportacao, 2 s --> U[GET .../importacoes/ultima]
  T -- mesma chave de consulta --> U
  F -- saiu de em_andamento --> R[router.refresh]
  N[Nova apostila] --> CA[CampoSubtopico]
  CA -- 300 ms, texto + frente --> B[GET /api/v1/admin/conteudos/subtopicos]
  B --> D[buscarSubtopicos: nível 3, frente, f_unaccent, LIMIT 20]
```

---

## Code Reuse Analysis

### Existing Components to Leverage

| Component | Location | How to Use |
| --- | --- | --- |
| `Modal` | `packages/ui/src/componentes/modal.tsx` | Ganha `tamanho: 'md' \| 'lg'`; o `lg` usa o token novo `--container-modal-lg: 720px` |
| `ModalConfirmacao` | `packages/ui/src/componentes/modal-confirmacao.tsx` | "Descartar a importação?" ao fechar sem confirmar (ADMIMP-18); é a exceção do "nunca modal sobre modal" do design system |
| `TelaImportacao`, `ImportadorCsv`, `AcompanhamentoDeImportacao` | `apps/web/app/admin/(painel)/_importacao/` | Vão para dentro do modal sem mudar a regra; o `ImportadorCsv` passa a avisar o que tem à mostra (`aoMudarEstado`) |
| `chaveDaUltimaImportacao` e o `refetchInterval` do acompanhamento | `_importacao/acompanhamento-importacao.tsx` | Saem para o hook `useUltimaImportacao`, usado pela faixa e pelo acompanhamento |
| `CampoSelecao` + `Formulario` | `packages/ui` | O `SeletorConcurso` do topo é um `CampoSelecao` num formulário próprio, com `aoMudar` que troca a URL, como a troca do concurso faz hoje no importador |
| `BarraFiltros` | `packages/ui/src/componentes/barra-filtros.tsx` | Ganha o filtro "Frente" na lista de apostilas |
| `listarApostilas`, `PARAMETROS_LISTA` | `packages/db/src/consultas/conteudos.ts`, `conteudos/parametros-lista.ts` | Ganham `frente` |
| `f_unaccent` + escape de `%` e `_` | `listarApostilas` | O mesmo trecho vai para `buscarSubtopicos` (extraído para uma função `trechoSemAcento`) |
| `rotaAdmin` | `apps/web/servidor/rotas/` | A rota da busca de subtópicos (401, 403, entrada pela query string) |
| `criarApostila` (subtópico nível 3 do concurso, na transação) | `packages/db/src/consultas/conteudos.ts` | Segue sendo a guarda do vínculo (N3) |

### Integration Points

| System | Integration Method |
| --- | --- |
| Tabela `assuntos` | Frentes: `nivel_arvore = 1`. Subtópico: `nivel_arvore = 3`, `pai_id` → item (nível 2), `pai_id` do item → frente. O importador do Raio X garante que o pai é sempre do nível de cima (`core/raiox/validar-linhas.ts:198`) |
| `conteudo_assuntos` | O filtro por frente sobe do vínculo ao subtópico, ao item e à frente |

---

## Components

### `Modal` com tamanho (packages/ui)

- **Purpose**: modal `md` (560px, padrão) ou `lg` (720px).
- **Location**: `packages/ui/src/componentes/modal.tsx`, token em `packages/ui/src/estilos/tokens.css`.
- **Interfaces**: `Modal({ aberto, aoMudar, titulo, tamanho = 'md', children })`.
- **Altura**: nos dois tamanhos, o conteúdo tem altura máxima da tela menos as margens (`max-h` com o token de espaço) e o corpo rola (`overflow-y-auto`); o título e o X ficam fixos no topo. Assim a tabela de recusados longa não empurra "Confirmar importação" para fora da tela (review R4).

### `CampoAutocompletar` (packages/ui)

- **Purpose**: escolher uma opção de uma lista que o servidor filtra pelo texto (padrão combobox do WAI-ARIA 1.2: `input role="combobox"`, `aria-expanded`, `aria-controls`, `aria-activedescendant`; `ul role="listbox"`, `li role="option"`).
- **Location**: `packages/ui/src/componentes/campo-autocompletar.tsx`.
- **Interfaces**: `CampoAutocompletar({ nome, rotulo, opcoes, carregando, aoDigitar, aoEscolher, textoNenhuma })` - `opcoes: {valor, rotulo}[]` vêm de quem usa; `aoDigitar(texto)` é chamado ao focar e a cada mudança do texto; `aoEscolher(opcao | null)` avisa quem usa da escolha e da limpeza; o valor escolhido vai ao formulário em `nome` (react-hook-form); setas movem, Enter escolhe, Esc fecha a lista; sem opções, mostra `textoNenhuma`.
- **Escolha e texto**: escolher põe o rótulo no campo e o `valor` no formulário. Editar o texto depois da escolha limpa o valor do formulário (`''`) e chama `aoEscolher(null)`; salvar sem escolher dá o erro do campo (o "Escolha o subtópico." do contrato de hoje). O formulário nunca guarda um id diferente do que o campo mostra (N3, review R5).
- **Dependencies**: `useFormContext`, `MolduraCampo` (rótulo e erro do campo).
- **Reuses**: o padrão de `CampoSelecao` para o registro no formulário e o erro.

### `useUltimaImportacao` e `FaixaUltimaImportacao` (apps/web)

- **Purpose**: a consulta da última importação, relida a cada 2 s em andamento, e a faixa curta da página (ADMIMP-03); ao sair de "Em andamento", a faixa chama `router.refresh()` (ADMIMP-06, ADMIMP-09).
- **Location**: `apps/web/app/admin/(painel)/_importacao/ultima-importacao.ts` (hook) e `faixa-importacao.tsx`.
- **Interfaces**: `useUltimaImportacao({ tipo, concursoId, urlUltima, inicial })`; `FaixaUltimaImportacao({ tipo, concursoId, urlUltima, inicial, unidadePacote })`.
- **Reuses**: o `useQuery` e o `STATUS` de `AcompanhamentoDeImportacao`, que passa a usar o hook e deixa o `router.refresh()` para a faixa (o `aoTerminar` dele continua devolvendo o importador ao começo).

### `ModalImportacao` (apps/web)

- **Purpose**: o botão "Importar" (secundário) e o modal `lg` com a `TelaImportacao` de cada tipo (ADMIMP-02, ADMIMP-04, ADMIMP-07, ADMIMP-08, ADMIMP-18).
- **Location**: `apps/web/app/admin/(painel)/_importacao/modal-importacao.tsx`.
- **Interfaces**: `ModalImportacao({ titulo, children: (aoMudarEstado: (estado: EstadoImportador) => void) => ReactNode })`, com `EstadoImportador = 'livre' | 'pendente' | 'confirmando'`. É componente do navegador e só é usado por outro componente do navegador (a `Tela*` de cada página), nunca direto na `page.tsx`, que é do servidor (review R1).
- **Fechar**: com pendência, X, Esc e clique fora abrem o `ModalConfirmacao` "Descartar a importação?" ("Descartar"); "Descartar" fecha, "Cancelar" volta ao modal como estava; sem pendência, fecha na hora.
- **Ciclo do estado** (review R2): o `ImportadorCsv` chama `aoMudarEstado('pendente')` quando há arquivo escolhido ou prévia à mostra, `'confirmando'` com o POST da confirmação em voo, e `'livre'` quando a confirmação cria a importação, quando não há arquivo nem prévia e quando ele desmonta (efeito de limpeza: fechar o modal, a remontagem pela `rodada` da `TelaImportacao`). Em `'confirmando'`, o modal não fecha (o `aoMudar(false)` é ignorado), então o descarte nunca corre com o POST da confirmação em voo.
- **Dependencies**: `Modal`, `ModalConfirmacao`, `Botao`.
- **A cadeia da prop**: `aoMudarEstado?: (estado: EstadoImportador) => void` entra no `ImportadorCsv`, nos três `Importador*` (`ImportadorApostilas`, `ImportadorQuestoes`, `ImportadorRaioX`) e na `TelaImportacao`, cujo `importador` passa a ser `(aoIniciar, aoMudarEstado) => ReactNode`.

### `SeletorConcurso` (apps/web)

- **Purpose**: o campo "Concurso" do topo das três páginas (ADMIMP-05).
- **Location**: `apps/web/app/admin/(painel)/_importacao/seletor-concurso.tsx`.
- **Interfaces**: `SeletorConcurso({ concursos, concursoId, rotaPagina })` - troca a URL para `<rotaPagina>?concurso=<id>`, sem os filtros da lista.
- **Reuses**: `CampoSelecao`, `Formulario`.
- **Sempre o concurso da URL** (review R3): quem usa o monta com `key={concursoId}`, então a troca pelo modal, voltar e avançar remontam o campo com o concurso novo. O formulário do `ImportadorCsv` segue a mesma regra: a `TelaImportacao` do modal recebe `key={concursoId}`, e o campo "Concurso" do modal sempre mostra o da página.

### Páginas

- `conteudos/page.tsx`, `questoes/page.tsx` e `raiox/page.tsx` (servidor) leem o painel e passam os dados para a `Tela*` de cada uma (navegador): `TelaConteudos`, `TelaQuestoes`, `TelaRaioX`. A `Tela*` monta o `CabecalhoPagina` com o `ModalImportacao` em `acoes` (em Conteúdos, ao lado do link "Nova apostila"), o `SeletorConcurso`, a `FaixaUltimaImportacao` e o conteúdo principal, que chega da página como `children` (a `ListaApostilas` ou os `Totais`) (review R1).
- A troca do concurso dentro do modal segue o `trocarConcurso` do `ImportadorCsv` (`router.replace` com `?concurso=`). O `ModalImportacao` mora na `Tela*`, que a troca da URL rerenderiza sem desmontar, então o modal segue aberto no concurso novo (ADMIMP-17).

### Filtro por frente na lista

- `ListaApostilasReq` ganha `frente: z.uuid().optional()`; `PARAMETROS_LISTA` ganha `frente: parseAsString`.
- `listarFrentes(concursoId)` em `db/consultas/conteudos.ts`: `{id, codigo, nome}` dos assuntos de nível 1 do concurso, em ordem de código.
- `listarApostilas` ganha `frenteId`: `EXISTS (SELECT 1 FROM conteudo_assuntos ca JOIN assuntos s ON s.id = ca.assunto_id JOIN assuntos i ON i.id = s.pai_id WHERE ca.conteudo_id = conteudos.id AND i.pai_id = frenteId)`.
- `listarApostilasDoAdmin` descarta a frente que não está em `listarFrentes(concursoId)` (ADMIMP-16); `painelConteudos` devolve também as frentes, para as opções do filtro.
- `ListaApostilas` põe "Frente" no `BarraFiltros`; o filtro volta à página 1 e entra no "Limpar filtros" (ADMIMP-15).

### Busca de subtópicos e "Nova apostila"

- Contratos: `BuscaSubtopicosReq` `{ concursoId: uuid, frenteId?: uuid, q?: string trim, até 100 }`; `SubtopicosRes` `{ itens: { id, codigo, nome, frenteId }[] }`.
- `buscarSubtopicos({ concursoId, frenteId, q })` em `db/consultas/conteudos.ts`: nível 3 do concurso, `JOIN` do item para achar a frente, filtro da frente e do texto (`trechoSemAcento` sobre `codigo || ' ' || nome`), `ORDER BY codigo LIMIT 20` (ADMIMP-11).
- Serviço `buscarSubtopicosDoAdmin` em `servidor/conteudos/subtopicos.ts`; rota `GET /api/v1/admin/conteudos/subtopicos` com `rotaAdmin` (ADMIMP-14).
- `paginaNovaApostila` devolve o concurso e `listarFrentes` (e não mais todos os subtópicos); `listarSubtopicosParaApostila` sai.
- `FormularioNovaApostila`: o campo "Frente" (`CampoSelecao`, `textoNenhuma` "Todas as frentes"; só do formulário, não vai no `CriarApostilaReq`) e o `CampoSubtopico`, que usa `useQuery` com a chave `[concursoId, frenteId, texto]` e o texto com espera de 300 ms, e entrega as opções ao `CampoAutocompletar`. O `CampoSubtopico` guarda a escolhida, `{ valor, rotulo, frenteId } | null`, a partir do `aoEscolher`; ao trocar a frente, se a escolhida tem outro `frenteId`, limpa o `subtopicoId` do formulário e o texto do campo (ADMIMP-13, review R5).

---

## Data Models

Nenhuma tabela ou coluna muda. As consultas novas leem `assuntos` (nível 1 e 3, `pai_id`) e `conteudo_assuntos`.

---

## Error Handling

- A busca de subtópicos com `concursoId` que não existe devolve lista vazia; com entrada fora do contrato, 400 do `rotaAdmin`.
- A frente da lista que não é do concurso é tirada no serviço, antes da consulta (ADMIMP-16).
- Uma falha da consulta de sugestões mostra o erro no campo pelo `feedback.erro` do catálogo, e o campo segue aceitando texto.

---

## Must never

| # | Mechanism |
| --- | --- |
| N1 | A rota `GET /api/v1/admin/conteudos/subtopicos` usa `rotaAdmin`: sem sessão 401, aluno 403, antes de chamar o serviço; teste de rota com as duas sessões (ADMIMP-14) |
| N2 | O modal só abre e fecha a tela: a importação mora no banco e no job, e fechar não chama rota nenhuma; a faixa, sempre montada, lê a mesma consulta e segue mostrando o andamento; reabrir monta o acompanhamento com a consulta em cache (ADMIMP-04) |
| N3 | O formulário manda só o id escolhido na sugestão; o servidor segue conferindo, na transação de `criarApostila`, que o subtópico é de nível 3 do concurso (CONTEUDO-18); teste de rota com um subtópico de outro concurso e com um de nível 2 (ADMIMP-12) |

---

## Risks & Concerns

| Concern | Location (file:line) | Impact | Mitigation |
| --- | --- | --- | --- |
| Teste da busca da lista intermitente com o `NuqsTestingAdapter` (oscila a URL) | `apps/web/app/admin/(painel)/conteudos/lista-apostilas.test.tsx` | O teste novo do filtro de frente pode herdar a oscilação | O teste novo confere a URL pedida (`onUrlUpdate`) e não o campo depois da troca; o teste antigo fica como está (decisão do dono na `019a`) |
| Ordem por código põe "DI-10" antes de "DI-2" | ADMIMP-10, ADMIMP-11 | A ordem das frentes e das sugestões é a do texto, não a do edital | É o que a spec aprovada pede, e é a ordem da lista de apostilas; o select de hoje usa `ordem_edital` |
| Dois intervalos de 2 s se a faixa e o modal usarem consultas diferentes | `_importacao/acompanhamento-importacao.tsx:55` | Pedidos em dobro | Os dois usam o mesmo hook e a mesma chave; o TanStack Query relê uma vez |
| A página do servidor renderiza o modal fechado: os testes de página (HTML do servidor) não veem o importador | `conteudos.integration.test.tsx`, `questoes.integration.test.tsx`, `raiox.integration.test.tsx` | CONTEUDO-01, IMPQ-01 e ARVORE-01 quebram | Q8: os testes passam a abrir o modal no navegador (jsdom) antes de conferir; rodam no fim, com o dono (Q10) |

---

## Tech Decisions

| Decision | Choice | Rationale |
| --- | --- | --- |
| Autossugestão | Componente próprio no padrão combobox do WAI-ARIA, sem biblioteca nova | `bibliotecas.md` não traz combobox; o Radix não tem |
| Quem filtra as sugestões | O servidor, 20 por vez (Q2) | Regra 2 do Kofi; os 389 subtópicos não vão ao navegador |
| Onde fica o padrão do modal de importação | `_importacao/modal-importacao.tsx` em `apps/web`, e a regra em `front-componentes-e-layout.md` §5 | O modal chama as rotas da API; o pacote `ui` não conhece a API |
| Frente da criação | Campo só do formulário | O vínculo continua sendo só o subtópico; a frente só restringe a busca |
