# Design System Kofi — Cores, Tipografia, Espaçamento e Responsividade

**Direção visual:** arquitetura de informação limpa, com muito respiro e alta legibilidade, pensada
para sessões longas de estudo (Livro Vivo, simulados de 3h30). Superfícies brancas, linha fina de 1px,
faixas suaves de destaque, hierarquia tipográfica firme e nenhuma poluição visual. A identidade é
editorial e diplomática: **Petróleo Profundo**, **Verde Esmeralda** e **Areia**.

Todos os valores abaixo viram tokens em `packages/ui/src/estilos/tokens.css` (bloco `@theme` do
Tailwind v4, seção 8), criado na primeira spec que tiver tela. **Use sempre o token, nunca o valor
solto.** Proibido hexadecimal em componente, valores arbitrários do Tailwind (`p-[13px]`,
`max-w-[1280px]`, `text-[#2A9674]`) e a paleta padrão do Tailwind (`bg-blue-600`, `text-gray-500`,
`shadow-xl`): o `@theme` desliga a paleta padrão com `--color-*: initial`.

Origem: premissas de design do dono do produto, adotadas em 2026-12-22 no lugar da paleta
teal/navy/gold que a PRD v2.1 citava na Parte 3 §1 (monorepo, `ui/`). Tons que reprovavam no WCAG AA foram escurecidos (marcados com
"ajustado" e o valor original).

## 1. Proporção visual (85 / 10 / 5)

- **85%** da interface em superfícies neutras (`fundo`, `fundo-destaque`, `fundo-sutil`) com texto `texto`.
- **10%** em Esmeralda: ações primárias, progresso, item ativo, links.
- **5%** nos acentos complementares: selos, pílulas, módulos, gráficos.
- Só modo claro na Onda 1. Sem modo escuro.

## 2. Cores

### Escalas da marca

| Escala | 50 | 100 | 500 | 700 | 900 | Papel |
|---|---|---|---|---|---|---|
| `petroleo` | `#F4F7F6` | `#E3ECEA` | `#234B53` | `#133A42` | `#0B282E` | estrutura e autoridade: texto, cabeçalhos escuros |
| `esmeralda` | `#EEF9F5` | `#D4EFE5` | `#2A9674` | `#1E7358` | `#124B39` | ação primária e progresso |
| `areia` | `#FAF8F2` | `#F2EFE4` | `#C8BE8F` | `#7E7242` (ajustado de `#8F824B`) | `#574E29` | prestígio editorial, Trilha Avançada |
| `neutro` | `#FAFAF8` | `#EFEFE9` | `#8A9491` | `#4E5D59` | `#1C2624` | bordas e leitura |

### Superfícies e bordas

| Token | Valor | Uso |
|---|---|---|
| `fundo` | `#FFFFFF` | fundo das páginas, cartões e listas |
| `fundo-destaque` | `petroleo-50` | faixa suave de cabeçalho (hero) |
| `fundo-sutil` | `areia-50` | campos, selos neutros, painéis secundários (painel da IA) |
| `fundo-hover` | `#EDF2F1` | hover em linhas do Raio-X, listas e tabelas |
| `fundo-marca` | `petroleo-900` | banners institucionais, popover de grifo |
| `fundo-sobreposicao` | `rgb(11 40 46 / 0.58)` | fundo atrás de modais |
| `borda` | `#DFE6E4` | borda padrão de cartões, listas e divisores |
| `borda-forte` | `#C2D0CD` | hover e separação estrutural |
| `borda-campo` | `neutro-500` | borda de campos de formulário (3,1:1, mínimo para limite de componente) |

`borda` e `borda-forte` são decorativas: nunca são o único limite de um controle interativo. Campo de
formulário usa `borda-campo`.

### Texto

| Token | Valor | Uso | Contraste sobre `fundo` |
|---|---|---|---|
| `texto` | `petroleo-900` | títulos e corpo principal | 15,5:1 |
| `texto-leitura` | `#1A2E33` | texto longo (Livro Vivo, dossiês) | 14,2:1 |
| `texto-secundario` | `#3E595F` | subtítulos, descrições, comentários | 7,5:1 |
| `texto-apagado` | `#5C7074` (ajustado de `#6C8489`) | metadados, contadores, rótulos | 5,2:1 (≥ 4,6:1 sobre `fundo-destaque`, `fundo-sutil` e `fundo-hover`) |
| `texto-inverso` | `#FFFFFF` (ajustado de `#F7F9F8`) | texto sobre botão colorido ou fundo escuro | — |

Nunca preto puro (`#000000`). `neutro-500` não é cor de texto (3,1:1): só borda e ícone decorativo.

### Ação primária

| Token | Valor | Uso |
|---|---|---|
| `primaria` | `esmeralda-700` | fundo do botão primário, link, item ativo, anel de foco (5,8:1 com `texto-inverso`) |
| `primaria-hover` | `esmeralda-900` | hover e pressionado do primário |
| `primaria-suave` | `esmeralda-50` | aba ativa, selo `Grátis`, fundo de item selecionado (com texto `esmeralda-700`, 5,4:1) |
| `progresso` | `esmeralda-500` | preenchimento de barra de progresso, ícone grande, gráfico |

**Nunca texto sobre `esmeralda-500`** (3,7:1 com branco). Ele é só preenchimento.

### Acentos complementares

| Acento | `-suave` (fundo) | base | `-texto` | Uso |
|---|---|---|---|---|
| `indigo` | `#EDF3F8` | `#3B6E9C` | `#234768` | Atualidades, DI/DIP, informação |
| `terracota` | `#FDF2EB` | `#B26135` (ajustado de `#C86D3B`) | `#8F461E` | Faixa A, atenção, FSRS "Difícil" |
| `ameixa` | `#F5EFF7` | `#7A4E82` | `#523058` | laboratórios de IA |
| `oliva` | `#F2F5EC` | `#667D42` | `#435429` | bibliografia |

A base de cada acento aceita `texto-inverso` por cima (todas ≥ 4,5:1). Selo e pílula usam `-suave` de
fundo e `-texto` de texto.

### Estados (feedback)

| Token | Valor | Fundo suave |
|---|---|---|
| `sucesso` | `#1E7358` | `sucesso-suave` `#EEF9F5` — acerto, concluído, "Atualizado" |
| `aviso` | `#9A6613` (ajustado de `#A66E14`) | `aviso-suave` `#FDF5E6` — atenção, alerta legislativo |
| `perigo` | `#C0352B` | `perigo-suave` `#FDECEC` — erro, Caderno de Erros, nota negativa |
| `informacao` | `#234768` | `informacao-suave` `#EDF3F8` — dicas, dossiês |

Todos passam 4,5:1 sobre o próprio fundo suave e sobre `fundo`.

### Mapeamento obrigatório no produto

| Elemento | Fundo | Texto ou cor |
|---|---|---|
| Faixa A (Raio-X) | `terracota-suave` | `terracota-texto` |
| Faixa B | `areia-50` | `areia-700` |
| Faixa C | `indigo-suave` | `indigo-texto` |
| Faixa D | `petroleo-50` | `neutro-700` |
| Trilha Iniciante | `primaria-suave` | `esmeralda-700` |
| Trilha Avançada | `petroleo-900` | `areia-500` (8,3:1) |
| Questão `nuclear_direta` (REQ-008) | `esmeralda-50` | `esmeralda-700` |
| Questão `aprofundamento` | `indigo-suave` | `indigo-texto` |
| Questão `fronteira_transversal` | `ameixa-suave` | `ameixa-texto` |
| FSRS (REQ-033): Errei · Difícil · Bom · Fácil | `perigo` · `terracota` · `primaria` · `indigo` | `texto-inverso` |
| Selo `Grátis` no menu lateral | `primaria-suave` | `esmeralda-700` |

### Marca-texto do Livro Vivo e do Meu Caderno (REQ-007, REQ-032)

| Token | Valor | Significado |
|---|---|---|
| `grifo-amarelo` | `#FBF0B2` | padrão |
| `grifo-menta` | `#CDEFE2` | conceito-chave |
| `grifo-azul` | `#D4E8F7` | jurisprudência, tratado |
| `grifo-rosa` | `#FADBD8` | pegadinha Cebraspe |

O texto continua `texto-leitura` sobre qualquer grifo.

Mapa de calor e paleta de gráficos: `front-graficos-e-arvores.md`.

### Regras de cor

- Uma tela tem **no máximo um botão primário** visível por área de ação.
- Cor nunca é o único sinal: acompanhe com ícone ou texto (certo/errado, status, faixa, mapa de calor).
- Contraste mínimo WCAG AA: 4,5:1 para texto normal, 3:1 para texto grande, ícones e limites de controles.
- Proibido gradiente decorativo, glassmorphism e sombra pesada em cartão comum.

## 3. Tipografia

Fontes via `next/font/google`:
- `font-sans` — **Source Sans 3**: 100% da interface (menus, botões, enunciados, comentários, dossiês)
  e padrão do Livro Vivo.
- `font-serifada` — **Source Serif 4**: só no título da página (h1 da Tela Inicial e de hero), no
  cabeçalho da apostila e como opção de fonte do leitor do Livro Vivo. Proibida em parágrafo de
  interface, enunciado, tabela e menu.
- Números (notas `+1,00 / -0,25`, cronômetro `03:29:45`, códigos `PI2-04.1`, contadores, valores em
  R$): `tabular-nums` na própria Source Sans 3. Não carregamos fonte monoespaçada.

| Papel | Classe | Tamanho / peso / entrelinha | Uso |
|---|---|---|---|
| Display | `font-serifada text-display font-semibold` | 36px / 600 / 1,15, `-0.02em` | título do hero e cabeçalho da apostila |
| Título de seção (h2) | `text-secao font-semibold` | 24px / 600 / 1,25 | "Mesa de Estudo de Hoje", "Todos os resultados" |
| Título de cartão / subtópico (h3) | `text-cartao font-semibold` | 17px / 600 / 1,35 | cartões, subtópicos do Raio-X, sanfonas |
| Corpo | `text-corpo` | 15px / 400 / 1,55 | padrão da interface: descrições, listas, comentários |
| Leitura longa | `text-leitura text-texto-leitura` | 18px / 400 / 1,7 | Livro Vivo, dossiês, textos-base |
| Metadado | `text-meta font-medium text-texto-apagado` | 13px / 500 / 1,4 | breadcrumb, contadores, pílulas de faixa |

Não pule níveis de título (h1 → h3). Não use negrito para frases inteiras.

**Texto longo:**
- Coluna de no máximo `max-w-leitura` (68ch).
- Espaço entre parágrafos de 1,25em, cor `texto-leitura`.
- Os controles do leitor (tamanho e fonte) são definidos na spec do REQ-007.

## 4. Espaçamento

Escala em múltiplos de 4px. **Só estes valores são permitidos:**
`1` (4px) · `2` (8px) · `3` (12px) · `4` (16px) · `6` (24px) · `8` (32px) · `12` (48px) · `16` (64px).

| Situação | Valor |
|---|---|
| Ícone ↔ texto, rótulo ↔ campo | `gap-2` (8px) |
| Itens dentro de um grupo (botões lado a lado, chips) | `gap-2` / `gap-3` |
| Entre campos de formulário | `gap-4` (16px) |
| Itens de lista | 0, com `divide-y divide-borda` dentro de um único contêiner |
| Padding interno de cartão e modal | `p-6` (24px) |
| Entre cartões em grade | `gap-6` (24px) |
| Entre seções de formulário | `gap-8` (32px) |
| Entre seções da página | `gap-12` (48px) |
| Padding da página | `px-8 py-8` em desktop; `px-4 py-6` abaixo de `md` |

## 5. Formas e profundidade

| Elemento | Raio | Borda | Sombra |
|---|---|---|---|
| Botões, campos, selos quadrados | `rounded-controle` (6px) | campo: `borda-campo` | nenhuma |
| Cartões, contêineres de lista, painéis | `rounded-cartao` (12px) | 1px `borda` | nenhuma |
| Busca, filtros em pílula, chips | `rounded-full` | 1px `borda` | nenhuma |
| Cartão flutuante de métricas, popovers, menus, modais | `rounded-cartao` | — | `shadow-flutuante` |

`shadow-flutuante` é a única sombra, e só para o que flutua acima da página.

## 6. Ícones

- Só `lucide-react`, com `strokeWidth={1.75}`. Tamanho 16px dentro de botões, listas e texto; 20px na
  navegação; 24px em estados vazios.
- Botão só com ícone exige `aria-label` e tooltip.
- Onde a PRD usa emoji em rótulos de botão (📖, ✍️, 🗂️, 📓), use o ícone lucide equivalente.
  Emojis só aparecem quando são conteúdo (ex.: a régua 🟢🟡🔴 da correção de idiomas).

## 7. Responsividade (desktop-first)

A referência de design é o **desktop (1280px a 1440px)**. A tela é desenhada e validada primeiro no
desktop e depois adaptada para telas menores com as variantes `max-*` do Tailwind v4.

| Faixa | Variante | Comportamento |
|---|---|---|
| ≥ 1280px | (padrão) | conteúdo centralizado até `max-w-conteudo` (1280px) |
| 1024–1279px | (padrão) | **layout de referência**: barra lateral fixa + conteúdo |
| 768–1023px | `max-lg:` | barra lateral recolhe para ícones; grades de 3–4 colunas viram 2 |
| 360–767px | `max-md:` | barra lateral vira menu (`Sheet`); grades viram 1 coluna; tabelas viram listas; botões do rodapé de formulário ocupam a largura toda |

Regras:
- Escreva o estilo do desktop sem prefixo e ajuste para baixo com `max-lg:` e `max-md:`.
  Não misture `md:` e `max-md:` na mesma propriedade.
- A aplicação continua funcionando a partir de **360px**, sem rolagem horizontal.
- Em telas de toque, alvos clicáveis de no mínimo 44×44px (use `max-md:min-h-11`).
- O Admin pode exigir ≥ 1280px (NFR-015). Abaixo disso, mostre aviso de tela recomendada, sem quebrar.

## 8. `tokens.css`

O arquivo nasce assim na primeira spec com tela. Nomes de token novos entram aqui no mesmo commit.

```css
@import 'tailwindcss';

@theme {
  --color-*: initial;

  --color-petroleo-50: #F4F7F6;  --color-petroleo-100: #E3ECEA;  --color-petroleo-500: #234B53;
  --color-petroleo-700: #133A42; --color-petroleo-900: #0B282E;
  --color-esmeralda-50: #EEF9F5;  --color-esmeralda-100: #D4EFE5; --color-esmeralda-500: #2A9674;
  --color-esmeralda-700: #1E7358; --color-esmeralda-900: #124B39;
  --color-areia-50: #FAF8F2;  --color-areia-100: #F2EFE4; --color-areia-500: #C8BE8F;
  --color-areia-700: #7E7242; --color-areia-900: #574E29;
  --color-neutro-50: #FAFAF8;  --color-neutro-100: #EFEFE9; --color-neutro-500: #8A9491;
  --color-neutro-700: #4E5D59; --color-neutro-900: #1C2624;

  --color-fundo: #FFFFFF;
  --color-fundo-destaque: var(--color-petroleo-50);
  --color-fundo-sutil: var(--color-areia-50);
  --color-fundo-hover: #EDF2F1;
  --color-fundo-marca: var(--color-petroleo-900);
  --color-fundo-sobreposicao: rgb(11 40 46 / 0.58);
  --color-borda: #DFE6E4;
  --color-borda-forte: #C2D0CD;
  --color-borda-campo: var(--color-neutro-500);

  --color-texto: var(--color-petroleo-900);
  --color-texto-leitura: #1A2E33;
  --color-texto-secundario: #3E595F;
  --color-texto-apagado: #5C7074;
  --color-texto-inverso: #FFFFFF;

  --color-primaria: var(--color-esmeralda-700);
  --color-primaria-hover: var(--color-esmeralda-900);
  --color-primaria-suave: var(--color-esmeralda-50);
  --color-progresso: var(--color-esmeralda-500);

  --color-indigo-suave: #EDF3F8;    --color-indigo: #3B6E9C;    --color-indigo-texto: #234768;
  --color-terracota-suave: #FDF2EB; --color-terracota: #B26135; --color-terracota-texto: #8F461E;
  --color-ameixa-suave: #F5EFF7;    --color-ameixa: #7A4E82;    --color-ameixa-texto: #523058;
  --color-oliva-suave: #F2F5EC;     --color-oliva: #667D42;     --color-oliva-texto: #435429;

  --color-sucesso: #1E7358;    --color-sucesso-suave: #EEF9F5;
  --color-aviso: #9A6613;      --color-aviso-suave: #FDF5E6;
  --color-perigo: #C0352B;     --color-perigo-suave: #FDECEC;
  --color-informacao: #234768; --color-informacao-suave: #EDF3F8;

  --color-calor-1: #FDECEC; --color-calor-2: #FCE2CC; --color-calor-3: #F8F0D2;
  --color-calor-4: #D4EFE5; --color-calor-5: #9EDCC6; --color-calor-vazio: var(--color-neutro-100);

  --color-grifo-amarelo: #FBF0B2; --color-grifo-menta: #CDEFE2;
  --color-grifo-azul: #D4E8F7;    --color-grifo-rosa: #FADBD8;

  --color-grafico-1: #2A9674; --color-grafico-2: #133A42; --color-grafico-3: #9C9470;
  --color-grafico-4: #3B6E9C; --color-grafico-5: #B26135; --color-grafico-6: #7A4E82;
  --color-grafico-7: #667D42;

  --font-sans: var(--fonte-source-sans), ui-sans-serif, system-ui, sans-serif;
  --font-serifada: var(--fonte-source-serif), ui-serif, Georgia, serif;

  --text-display: 2.25rem;   --text-display--line-height: 1.15; --text-display--letter-spacing: -0.02em;
  --text-secao: 1.5rem;      --text-secao--line-height: 1.25;
  --text-cartao: 1.0625rem;  --text-cartao--line-height: 1.35;
  --text-corpo: 0.9375rem;   --text-corpo--line-height: 1.55;
  --text-leitura: 1.125rem;  --text-leitura--line-height: 1.7;
  --text-meta: 0.8125rem;    --text-meta--line-height: 1.4;

  --radius-controle: 6px;
  --radius-cartao: 12px;
  --shadow-flutuante: 0 8px 24px -4px rgb(11 40 46 / 0.08), 0 2px 6px -1px rgb(11 40 46 / 0.04);

  --container-conteudo: 1280px;
  --container-leitura: 68ch;
}
```

`--fonte-source-sans` e `--fonte-source-serif` são as variáveis que o `next/font` define no `<html>`
do layout raiz.
