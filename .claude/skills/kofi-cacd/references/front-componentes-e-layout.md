# Componentes, Layout e Quando Usar Cada Elemento

## 1. Componentização: as três camadas

| Camada | Pasta | O que vai lá | Pode importar |
|---|---|---|---|
| Primitivos | `packages/ui/src/primitivos/` | componentes do shadcn (Button, Dialog, Input…), quase sem alteração | Radix, Tailwind |
| Componentes Kofi | `packages/ui/src/componentes/` | componentes genéricos com o padrão Kofi (catálogo abaixo) | primitivos |
| Componentes de feature | `apps/web/app/(aluno)/<feature>/_componentes/` | peças específicas de uma tela | componentes Kofi, primitivos |

Regras:
- **Telas (`page.tsx`) só montam componentes.** Sem `<div>` com dezenas de classes, sem lógica de
  formatação, sem JSX longo. Uma `page.tsx` cabe em uma tela de editor.
- Um componente faz uma coisa. Separe um pedaço da tela em componente próprio quando ele tem uma
  responsabilidade clara (um formulário, um cartão, um bloco com estado). Não pique a tela em
  componentes que só existem para encurtar o arquivo (regra de simplicidade da tlc).
- **Antes de criar, procure no catálogo e em `packages/ui`.** Se existe algo com a mesma finalidade,
  use. Se a spec atual pede algo que ele não faz, adicione uma variante (`cva`) em vez de criar outro.
- Componente de feature usado em **duas ou mais features** sobe para `packages/ui/src/componentes/`.
  Antes disso, ele fica na feature.
- Componentes visuais não buscam dados. Quem busca é o Server Component da página ou um hook.
- Props tipadas, nomes em português, sem `className` livre para mudar cores (só para layout externo:
  margem, largura, posição no grid).
- Variantes com `cva`. Combinação de classes com `cn()`.
- Todo componente interativo funciona por teclado e tem foco visível.

## 2. Catálogo de componentes Kofi (usar sempre estes)

O catálogo é a **lista de nomes e finalidades** combinada para o projeto, não uma tarefa de criar tudo.
Cada componente é criado **na primeira feature que precisar dele**, com o nome daqui, e a partir daí é
reutilizado. Nunca crie componentes do catálogo antes de uma spec pedir.

**Estrutura de página**
- `CascaAplicacao` — barra lateral + barra superior (aluno e Admin têm variantes)
- `CabecalhoPagina` — título, descrição, breadcrumb (Admin) e ações
- `Secao` — título h2 opcional + conteúdo, com o espaçamento padrão entre seções
- `EstadoVazio`, `EstadoErro`, `EsqueletoLista`, `EsqueletoCartao`

**Dados**
- `Cartao`, `CartaoProduto`, `CartaoMetrica`
- `ListaItens` + `ItemLista`
- `TabelaDados` (TanStack Table), `Paginacao`
- `BarraBusca`, `BarraFiltros`, `ChipFiltro`
- `ArvoreAssuntos` (ver `graficos-e-arvores.md`)
- `GraficoBarras`, `GraficoLinha`, `GraficoArea`, `Histograma`, `MapaCalor`, `BarraProgresso`

**Ações e sobreposições**
- `Botao` (variantes: `primario`, `secundario`, `fantasma`, `perigo`, `link`)
- `MenuAcoes` (botão "⋯" com ações extras)
- `Modal`, `ModalConfirmacao`, `PainelLateral`
- `ModalDestravamento` (REQ-011), `ModalBoasVindas` (REQ-002)

**Status**
- `Selo` (variantes: `gratis`, `plano`, `sucesso`, `aviso`, `perigo`, `neutro`)
- `Cadeado` (item bloqueado no Free)
- `Aviso` (caixa de mensagem fixa na página; ver `feedback.md`)

**Formulário** (ver `formularios-e-buscas.md`)
- `Formulario`, `GrupoCampos`, `RodapeFormulario`
- `CampoTexto`, `CampoTextoLongo`, `CampoSelecao`, `CampoBusca`, `CampoCheckbox`, `CampoRadio`,
  `CampoInterruptor`, `CampoMoeda`, `CampoCPF`, `CampoCEP`, `CampoTelefone`
- `CampoData`, `CampoPeriodo`, `CampoHora`, `CampoDataHora`

Se uma feature precisar de um componente genérico que não está na lista, crie-o em
`packages/ui/src/componentes/` e acrescente o nome à lista acima no mesmo commit.

## 3. Posicionamento padrão

**Página**
```
┌──────────┬─────────────────────────────────────────────────────┐
│          │ Barra superior: [busca global]   [sineta] [avatar]  │
│  Barra   ├─────────────────────────────────────────────────────┤
│  lateral │ Breadcrumb (só Admin)                                │
│          │ Título h1                          [Ação primária]  │
│          │ Descrição curta                    [Secundária] [⋯] │
│          │ ─ BarraBusca + BarraFiltros (se houver lista) ─     │
│          │ Conteúdo                                             │
└──────────┴─────────────────────────────────────────────────────┘
```
- Ações da página ficam **à direita do título**. No máximo 1 primária e 2 secundárias; o resto vai no `MenuAcoes`.
- Abaixo de `md`, as ações descem para baixo do título e ocupam a largura toda.

**Larguras máximas do conteúdo**
| Tipo de tela | Largura |
|---|---|
| Leitura (Livro Vivo, dossiê, artigo de ajuda) | `max-w-prose` (~72 caracteres) |
| Formulário | `max-w-2xl` |
| Listas, painéis, Tela Inicial, Admin | largura toda até `max-w-screen-2xl` |

**Formulário e modal**
- Botões no rodapé, **alinhados à direita**: `[Cancelar]` (secundário) à esquerda de `[Salvar]` (primário).
- Ação destrutiva (Excluir) fica **à esquerda** do rodapé, separada das demais.
- Rótulo do botão é um verbo que diz o resultado: "Salvar nota", "Gerar bateria", "Pagar com Pix". Nunca "OK" ou "Enviar".

## 4. Cartão, lista ou tabela?

| Use | Quando | Exemplos no Kofi |
|---|---|---|
| **Cartão** | itens independentes, com conteúdo visual diferente e ações próprias; poucos itens (até ~12); o usuário escolhe um | 5 produtos da Tela Inicial, cartões de métrica, simulados disponíveis, planos no checkout |
| **Lista** | itens do mesmo tipo, lidos em sequência, com 1 ação principal cada; quantidade qualquer | Mesa de Hoje, Caderno de Erros, notas do Meu Caderno, notificações, Raio-X |
| **Tabela** | comparar vários atributos entre muitos registros, ordenar e filtrar por coluna | Admin (alunos, questões, vouchers, métricas), histórico de faturas |

Regras:
- **Nunca cartão dentro de cartão.**
- Na área do aluno, tabela com mais de 4 colunas vira lista abaixo de `md`.
- Grade de cartões: 3 ou 4 colunas no desktop, 2 em `max-lg:`, 1 em `max-md:`. Cartões da mesma grade têm a mesma altura.
- Cartão inteiro clicável só quando ele tem uma única ação. Com várias ações, use botões dentro dele.
- Toda lista e tabela tem estado de carregamento (esqueleto), estado vazio e estado de erro.

## 5. Modais: quando usar

| Componente | Use quando | Não use quando |
|---|---|---|
| `ModalConfirmacao` (AlertDialog) | ação destrutiva, irreversível ou financeira: excluir, cancelar licença, pedir reembolso, finalizar simulado, sair com alterações não salvas | a ação pode ser desfeita (prefira executar e oferecer "Desfazer" no toast) |
| `Modal` (Dialog) | tarefa curta e focada, de até 5 campos, sem sair do contexto (ex.: salvar nota no caderno, reportar imprecisão); decisão bloqueante prevista na PRD (Boas-Vindas, Destravamento) | formulários longos ou em etapas, conteúdo para ler, navegação |
| `PainelLateral` (Sheet) | ver ou editar um item sem perder a lista de vista (Admin: editar questão; aluno: detalhes de um erro); filtros abaixo de `md` | fluxos com várias etapas |
| **Página própria** | formulário com mais de 5 campos ou com etapas (cronograma, checkout, criar simulado no Admin), conteúdo que merece URL própria | — |

Regras para todos:
- **Nunca modal sobre modal.** A única exceção é a confirmação de "descartar alterações" ao fechar.
- Modal não abre sozinho, exceto os previstos na PRD (Boas-Vindas). O NPS é painel não bloqueante.
- Tamanhos fixos: `sm` 400px (confirmação), `md` 560px (padrão), `lg` 720px (Destravamento). Abaixo de
  `md`, ocupa a tela toda.
- Fecha por X, Esc e clique fora. Se houver formulário alterado, pede confirmação antes de fechar.
- Título sempre presente (h2). Foco vai para o primeiro campo ou para o botão principal; ao fechar,
  volta ao elemento que abriu.
- `ModalConfirmacao` descreve a consequência ("O reembolso de R$ 1.000,00 será estornado e seu acesso
  volta ao plano Gratuito.") e o botão repete o verbo ("Cancelar e reembolsar"), na variante `perigo`
  quando destrutivo.

## 6. Divisores, abas e sanfonas

**Divisor (`Separator`)**
- Use: entre grupos de natureza diferente dentro da mesma superfície (grupos do menu lateral, blocos de
  um painel lateral, entre itens de uma lista densa sem fundo próprio).
- Não use: entre cartões, logo abaixo de títulos, entre seções que já têm fundo ou espaçamento, junto
  com borda no mesmo lugar (linha dupla), dentro de formulários curtos.
- Regra prática: se `gap-8` ou `gap-12` já separa bem, não ponha divisor.

**Abas (`Tabs`)**
- Use para visões paralelas do **mesmo objeto**, quando o usuário vê uma de cada vez (ex.: as 3 abas da
  gaveta do Raio-X; Trilha Iniciante ⇄ Avançada).
- No máximo 5 abas. Nunca abas dentro de abas. A aba ativa fica na URL quando a tela é compartilhável.

**Sanfona (`Accordion`)**
- Use para detalhes opcionais que a maioria não precisa ver (FAQ, detalhes de fatura).
- Não use para árvores (use `ArvoreAssuntos`) nem para esconder conteúdo principal.

## 7. Estados de carregamento

- Listas, cartões e tabelas: **esqueleto** com o formato do conteúdo (`EsqueletoLista`, `EsqueletoCartao`).
- Botão durante envio: spinner dentro do botão + desabilitado + texto no gerúndio ("Salvando…").
- Chamadas de IA (até 45 s): indicador com texto que muda por etapa ("Lendo sua resposta…", "Corrigindo…").
- Use `loading.tsx` e `Suspense` do Next.js por seção, não uma tela de carregamento inteira.
- Nunca deixe a tela vazia sem indicação.
