# Gráficos e Árvores de Dados

## 1. Árvores — `@headless-tree/react`

Toda árvore da aplicação usa **um único componente**: `ArvoreAssuntos`, em
`packages/ui/src/componentes/arvore/`, construído com `@headless-tree/core` + `@headless-tree/react`
e virtualizado com `@tanstack/react-virtual`.

Proibido montar árvore com sanfonas aninhadas, listas recursivas feitas à mão ou outra biblioteca.

**Onde é usada**
| Tela | Modo | Recursos |
|---|---|---|
| Raio-X do Edital (REQ-007) | `modo="leitura"` | expandir/recolher, checkbox Concluído, busca, gaveta de detalhes |
| Cronograma, etapa 2 (REQ-004) | `modo="selecao"` | checkboxes com estado parcial, atalhos "1ª Fase TPS (381)" e "Todo o Edital (389)" |
| Filtro de assuntos no Treino Livre e no Meu Caderno | `modo="selecao"` | dentro de `PainelLateral` ou `CampoSelecao` de árvore |
| Admin — Árvore de Assuntos (REQ-017, `017c`) | `modo="edicao"` | arrastar e soltar (mouse e teclado), renomear |

**Exceção: o Raio X do Admin em colunas (`017b`, Q5).** Em `/admin/raiox`, o Raio X aparece em três
colunas lado a lado, "Frentes", "Itens" e "Subtópicos": escolher uma frente mostra os itens dela, e escolher
um item mostra os subtópicos. Não é árvore: são três listas planas, uma por nível, montadas da mesma lista
plana da API (`NoDoRaioX`). Cada nó tem caixa de marcar, para a exclusão em massa. A `ArvoreAssuntos` em
`modo="edicao"` entra na `017c`.

**Regras**
- Os dados chegam **planos** da API (`id`, `pai_id`, `ordem`, `nivel_arvore`) e o componente monta a
  hierarquia. Não monte a árvore no servidor para enviar aninhada.
- A regra de propagação (pai concluído conclui filhos etc.) é do **servidor** (`PUT /conhecimento/{id}`).
  A árvore só mostra o resultado devolvido. Atualização otimista é permitida, mas o estado final é o do servidor.
- Linha fechada segue o padrão do Raio-X: checkbox, código, selo de faixa A–D, título, resumo discreto, seta.
- Teclado: setas navegam, → expande, ← recolhe, Espaço marca, Enter abre. Atributos ARIA `tree`/`treeitem`
  vêm da biblioteca; não remova.
- Na UI do aluno, nunca use as palavras "nó" ou "folha". Diga "tópico" e "subtópico".

## 2. Gráficos — `recharts` via shadcn `Chart`

Todo gráfico usa os componentes Kofi abaixo, de `packages/ui/src/componentes/graficos/`, construídos
sobre `recharts` com o `ChartContainer` do shadcn. **Nenhum outro arquivo importa `recharts` diretamente.**

| Componente | Para | Uso no Kofi |
|---|---|---|
| `GraficoBarras` | comparar categorias (horizontal quando os rótulos são longos) | desempenho por frente × média da turma (pós-simulado) |
| `Histograma` | distribuição de valores | distribuição de notas da turma, com a posição do aluno marcada |
| `GraficoLinha` | evolução no tempo | evolução das notas nos simulados; métricas do Admin |
| `GraficoArea` | volume acumulado no tempo | cadastros e receita no Admin |
| `GraficoBarras` empilhado | composição por dia | custo de IA Flash × Pro por dia (REQ-025) |
| `MapaCalor` | desempenho em grade (frentes × subtópicos) | mapa de calor do pós-simulado (REQ-010). **Componente próprio em CSS grid, não recharts.** |
| `BarraProgresso` | um percentual isolado | progresso na Base de Conhecimento, uso de cota |

Não use pizza, rosca, radar nem 3D. "Top 10 Lacunas" é uma **lista ordenada** com barra, não um gráfico.

**Cores dos gráficos** (tokens `grafico-1` a `grafico-7` em `front-design-system.md` §8), nesta ordem. Os valores abaixo são do tema claro; os do tema escuro estão em `front-design-system.md` §2, "Tema escuro", e valem também para `calor-*`.
Todas passam 3:1 sobre `fundo`:

| Ordem | Token | Valor | Uso |
|---|---|---|---|
| 1 | `grafico-1` | `#2A9674` (esmeralda) | o aluno / série principal |
| 2 | `grafico-2` | `#133A42` (petróleo) | média da turma / benchmark |
| 3 | `grafico-3` | `#9C9470` (areia, ajustado de `#C8BE8F`) | |
| 4 | `grafico-4` | `#3B6E9C` (índigo) | |
| 5 | `grafico-5` | `#B26135` (terracota) | |
| 6 | `grafico-6` | `#7A4E82` (ameixa) | |
| 7 | `grafico-7` | `#667D42` (oliva) | |

- Série do aluno sempre na cor 1; média/referência sempre na cor 2.
- Linha de referência tracejada para a nota de corte (120,00) e para a média.
- Escala do mapa de calor (5 faixas + sem itens, REQ-010), sempre com o número na célula em `texto`:

| Acerto | Token | Fundo | Contraste do número |
|---|---|---|---|
| 0–20% | `calor-1` | `#FDECEC` | 13,6:1 |
| 21–40% | `calor-2` | `#FCE2CC` | 12,4:1 |
| 41–60% | `calor-3` | `#F8F0D2` | 13,6:1 |
| 61–80% | `calor-4` | `#D4EFE5` | 12,7:1 |
| 81–100% | `calor-5` | `#9EDCC6` | 10,0:1 |
| sem itens | `calor-vazio` | `neutro-100` | 13,4:1 |

As faixas são suaves e próximas entre si. A célula mostra sempre o percentual, e a legenda lista as
faixas com o intervalo escrito.

**Regras de todos os gráficos**
- Título (h3) e uma frase que diz a conclusão ("Você ficou acima da média em 9 de 14 frentes").
- Eixos com rótulo e números no formato brasileiro (`1.234,5`, `R$`, `%`). Formatação pelas funções de `@kofi/core/formatacao`.
- Tooltip com o padrão do shadcn (`ChartTooltipContent`).
- Legenda só quando há mais de uma série.
- Sem dados: `EstadoVazio` no lugar do gráfico, nunca eixos vazios.
- Acessibilidade: `aria-label` com o resumo e uma tabela equivalente acessível (oculta visualmente ou
  em "Ver dados").
- Carregue os gráficos com import dinâmico (`next/dynamic`), pois são pesados.
