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
- `TabelaDados` (TanStack Table), `Paginacao`. Com a prop `selecao`, a primeira coluna tem as caixas de
  marcar e a do cabeçalho marca só as linhas da página, com estado parcial (`017b`, ações em massa)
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
- `CampoTexto`, `CampoTextoLongo`, `CampoSelecao`, `CampoAutocompletar`, `CampoBusca`, `CampoCheckbox`, `CampoRadio`,
  `CampoInterruptor`, `CampoMoeda`, `CampoPercentual`, `CampoCPF`, `CampoCEP`, `CampoTelefone`, `CampoArquivo`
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
| Leitura (Livro Vivo, dossiê, artigo de ajuda) | `max-w-leitura` (68ch) |
| Formulário | `max-w-2xl` |
| Listas, painéis, Tela Inicial, Admin | largura toda até `max-w-conteudo` (1280px) |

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
- **Lista é um único contêiner** (`rounded-cartao`, 1px `borda`) com divisórias internas
  (`divide-y divide-borda`). Nunca vários cartões empilhados com sombra (Raio-X, Mesa de Hoje, Caderno).
- Cartão tem borda de 1px e nenhuma sombra. `shadow-flutuante` só no cartão flutuante de métricas,
  em popovers, menus e modais.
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
- Tamanhos fixos: `sm` 400px (confirmação), `md` 560px (padrão), `lg` 720px (Destravamento e importação do
  Admin; `<Modal tamanho="lg">`, token `--container-modal-lg`). Abaixo de `md`, ocupa a tela toda. O título
  fica fixo e o corpo rola quando passa da altura da tela.
- Fecha por X, Esc e clique fora. Se houver formulário alterado, pede confirmação antes de fechar.
- Título sempre presente (h2). `sobretitulo` põe uma linha curta em maiúsculas, cor `primaria`, acima
  dele (o passo de aceite do Destravamento). Foco vai para o primeiro campo ou para o botão principal; ao fechar,
  volta ao elemento que abriu.
- `ModalConfirmacao` descreve a consequência ("O reembolso de R$ 1.000,00 será estornado e seu acesso
  volta ao plano Gratuito.") e o botão repete o verbo ("Cancelar e reembolsar"), na variante `perigo`
  quando destrutivo.

**Padrão de importação do Admin (req-019d, exceção à regra dos 5 campos).** Páginas com importação em massa
(Conteúdos, Questões, Raio X) abrem no conteúdo principal (lista ou totais), nunca no importador:
- Cabeçalho com o botão secundário "Importar" (ícone `Upload`), à esquerda do primário da página quando
  houver (ex.: "Nova apostila"). O campo "Concurso" fica no topo da página e também dentro do modal; trocar
  em qualquer um leva a página para `?concurso=<id>`, e o modal segue aberto.
- Acima do conteúdo, uma faixa curta com o status da última importação; ela relê o andamento e recarrega a
  página quando a importação termina.
- "Importar" abre o `ModalImportacao` (`apps/web/app/admin/(painel)/_importacao/modal-importacao.tsx`),
  `lg`, com o importador (escolha, "Ver prévia", "Confirmar importação") e o acompanhamento completo.
- Fechar nunca cancela a importação confirmada. Com arquivo escolhido ou prévia sem confirmar, fechar pergunta
  "Descartar a importação?" (a exceção do modal sobre modal); com a confirmação em voo, o modal não fecha.

## 6. Divisores, abas e sanfonas

**Divisor (`Separator`)**
- Use: entre grupos de natureza diferente dentro da mesma superfície (grupos do menu lateral, blocos de
  um painel lateral), entre os itens de uma lista (`divide-y`) e entre as colunas do cartão de métricas.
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

## 7. Estados de toda tela

Toda página ou lista implementa: **carregando** (esqueleto com as dimensões exatas, sem deslocar o
layout), **vazio** (ícone sutil + 1 frase + 1 ação), **erro** (mensagem amigável + "Tentar novamente"),
**preenchido** e, quando se aplica, **bloqueado (Free)** e **sem permissão**. Textos em `front-feedback.md`.

## 8. Estados de carregamento

- Listas, cartões e tabelas: **esqueleto** com o formato do conteúdo (`EsqueletoLista`, `EsqueletoCartao`).
- Botão durante envio: spinner dentro do botão + desabilitado + texto no gerúndio ("Salvando…").
- Chamadas de IA (até 45 s): indicador com texto que muda por etapa ("Lendo sua resposta…", "Corrigindo…").
- Use `loading.tsx` e `Suspense` do Next.js por seção, não uma tela de carregamento inteira.
- Nunca deixe a tela vazia sem indicação.

## 9. Layout das telas principais

Ponto de partida do Design de cada REQ. A PRD decide o conteúdo e o comportamento; isto decide a
disposição. A spec da feature pode refinar, nunca contrariar sem decisão do dono.

**Casca do aluno (`CascaAplicacao`)**
- Barra superior: altura fixa `h-16` (64px), `fundo`, borda inferior 1px `borda`. Logo Kofi CACD à
  esquerda, busca em pílula ao centro (`rounded-full`, `fundo-sutil`), à direita a sineta de Alertas
  de Atualização, Ajuda e o avatar.
- `acaoTopo` põe uma ação antes desses itens, no canto direito da barra superior. No aluno é o botão
  "Upgrade" (primário), que abre o modal de destravamento e só aparece para quem não tem o Passaporte
  Avançado no concurso escolhido (req-011a).
- Menu lateral na ordem: Tela Inicial, Raio-X do Edital, Cronograma, Questões, Simulados, Flashcards,
  Idiomas & Lit IA, Discursivas IA, Atualidades, Meu Caderno. Os itens 100% gratuitos (Raio-X do
  Edital, Cronograma, Meu Caderno) levam o `Selo` `gratis`, discreto.

**Tela Inicial em 2 estados (REQ-003)**
- *Modo Descoberta:* faixa hero em `fundo-destaque` com boas-vindas e um convite discreto para montar
  o Cronograma; abaixo, grade de 5 `CartaoProduto` (borda 1px, `rounded-cartao`, ícone, título,
  2 linhas de descrição, selo de degustação) para os 5 produtos pagos.
- *Modo Rotina Diária:* faixa hero + cartão flutuante de métricas (`shadow-flutuante`, sobreposto à
  borda inferior do hero) com 4 colunas separadas por divisórias verticais: Progresso no Edital %,
  Dias até a Prova, Previsão de Término, Flashcards Vencidos Hoje. Abaixo, a **Mesa de Estudo de Hoje**
  como lista (contêiner único, `divide-y`), cada subtópico com as ações em linha (Ler Apostila,
  20 Questões, 18 Flashcards, Concluir).

**Raio-X do Edital (REQ-007)**
- No topo, filtros em pílula: Frente, Faixa A–D, Status, Incidência.
- Linha fechada com 48px de altura (`min-h-12`): checkbox, código, selo da faixa, título, resumo
  (Apostila · 12/20 Q) e seta. Árvore e linha seguem `front-graficos-e-arvores.md`.
- Linha aberta: gaveta com 3 abas (aba ativa em `primaria-suave` com texto `primaria`):
  Apostilas (Dupla Trilha), Questões & 18 Flashcards, Bibliografia Gratuita & Incidência.

**Livro Vivo (REQ-007) e Meu Caderno (REQ-032)**
- Coluna central `max-w-leitura`, índice lateral recolhível à esquerda e seletor segmentado no topo
  Trilha Iniciante | Trilha Avançada (troca em 1 clique).
- Selecionar um trecho abre popover em `fundo-marca` com as cores de grifo e "+ Salvar no Meu Caderno".
- Rodapé discreto com a marca do fingerprint e "✓ Marcar leitura concluída".

**Laboratórios de IA (REQ-035 Idiomas & Lit, REQ-036 Discursivas)**
- Tela dividida 60% / 40%. Esquerda: enunciado e área de resposta (contador de palavras; nas
  Discursivas, estimativa de linhas manuscritas). Direita: painel da correção em `fundo-sutil`, borda
  esquerda 1px e cabeçalho com acento `ameixa`, com o retorno estruturado (🟢🟡🔴, Lista Viva, ou
  Notas de Conteúdo + CGPL + Reescrita Diplomática).

**Simulados (REQ-009, REQ-010)**
- Durante a prova, modo foco: barra superior reduzida ao título do caderno, cronômetro
  (`tabular-nums`), progresso (42/120) e "Finalizar turno". Sem menu lateral.
- Pós-simulado (sem blur no Free): cartão flutuante com a Nota Líquida, Benchmark (≥ 30 alunos), Mapa
  de Calor e a lista das Top 10 Lacunas.

**Checkout (REQ-011)**
- Cabeçalho mínimo (só logo e avatar, sem menus de saída).
- Duas colunas 65% / 35%. Esquerda: campos altos (44–48px) com validação imediata (borda `sucesso` +
  ícone), formas de pagamento empilhadas (Pix em destaque, Cartão 1x–12x), dados fiscais e o aceite
  dos Termos v1.1. Direita: cartão fixo (`sticky`) com o resumo do Passaporte ou Avulso, campo de
  voucher e o valor total.

**Modal de Destravamento (REQ-011)**
- Fundo `fundo`, tipografia limpa, comparação objetiva entre Passaportes e Avulsos, fecha por Esc e X.
- Fica em `apps/web/app/(aluno)/_destravamento/`. `useModalDestravamento(pontoBloqueio)` abre o modal e lê
  a oferta no servidor a cada abertura. "Assinar" troca os cartões pelo passo de aceite no mesmo `Modal`;
  fechar volta aos cartões (req-011a).
