# Design System Kofi — Cores, Tipografia, Espaçamento e Responsividade

Todos os valores abaixo existem como tokens em `packages/ui/src/estilos/tokens.css` (bloco `@theme` do
Tailwind v4). **Use sempre o token, nunca o valor solto.** Proibido hexadecimal em componente e
valores arbitrários do Tailwind (`p-[13px]`, `text-[#14796f]`).

## 1. Cores

### Marca

| Token | Valor | Uso | Não usar para |
|---|---|---|---|
| `primaria` | `#14796f` (teal) | botão primário, links, foco, item ativo do menu | fundos grandes |
| `primaria-escura` | `#0f5f57` | hover/pressionado do primário | |
| `secundaria` | `#123a46` (navy) | títulos, texto forte, fundo da barra lateral | botões de ação |
| `destaque` | `#c89b3c` (gold) | selo `Grátis`, selos de plano, destaques decorativos | **texto sobre fundo branco** (contraste 2,6:1, reprovado) |

Texto sobre `destaque` é sempre `secundaria` (contraste 4,8:1).

### Estados (feedback)

| Token | Valor | Uso |
|---|---|---|
| `sucesso` | `#15803d` | confirmação, acerto, concluído |
| `aviso` | `#b45309` | atenção, prazo perto do fim, atraso |
| `perigo` | `#b91c1c` | erro, ação destrutiva, item errado |
| `informacao` | `#1d4ed8` | dica, novidade, alerta legislativo |

Cada estado tem também um fundo suave (`sucesso-suave` etc., ~10% de opacidade) para caixas de aviso.

### Neutros

| Token | Valor | Uso |
|---|---|---|
| `fundo` | `#ffffff` | fundo de página e cartões |
| `fundo-sutil` | `#f5f7f8` | fundo de áreas agrupadas, cabeçalho de tabela, linha em hover |
| `borda` | `#dde3e5` | bordas de campos, cartões e divisores |
| `texto` | `#1f2d33` | texto corrido |
| `texto-secundario` | `#5b6b70` | descrições, metadados, placeholders (contraste 5,5:1) |

### Regras de cor

- Uma tela tem **no máximo um botão primário** visível por área de ação.
- Cor nunca é o único sinal: acompanhe com ícone ou texto (certo/errado, status, mapa de calor).
- Contraste mínimo WCAG AA: 4,5:1 para texto normal, 3:1 para texto grande e ícones.
- Sem modo escuro na Onda 1.

## 2. Tipografia

- Interface: **Inter** (via `next/font`).
- Leitura do Livro Vivo e dos dossiês: **Source Serif 4**, 18px, altura de linha 1,7, largura máxima de 72 caracteres.

| Papel | Classe | Uso |
|---|---|---|
| Título da página (h1) | `text-3xl font-semibold text-secundaria` | um por página |
| Título de seção (h2) | `text-2xl font-semibold text-secundaria` | |
| Subtítulo (h3) | `text-xl font-semibold` | títulos de cartão, grupos de formulário |
| Corpo | `text-base` (16px) | padrão |
| Apoio | `text-sm text-texto-secundario` | descrições, ajuda de campo |
| Legenda | `text-xs text-texto-secundario` | só metadados (datas, contagens) |

Não pule níveis de título (h1 → h3). Não use negrito para frases inteiras.

## 3. Espaçamento

Escala em múltiplos de 4px. **Só estes valores são permitidos:**
`1` (4px) · `2` (8px) · `3` (12px) · `4` (16px) · `6` (24px) · `8` (32px) · `12` (48px) · `16` (64px).

| Situação | Valor |
|---|---|
| Ícone ↔ texto, rótulo ↔ campo | `gap-2` (8px) |
| Itens dentro de um grupo (botões lado a lado, chips) | `gap-2` / `gap-3` |
| Entre campos de formulário | `gap-4` (16px) |
| Entre itens de lista | `gap-3` (12px), ou 0 com divisor em listas densas |
| Padding interno de cartão e modal | `p-6` (24px) |
| Entre cartões em grade | `gap-6` (24px) |
| Entre seções de formulário | `gap-8` (32px) |
| Entre seções da página | `gap-12` (48px) |
| Padding da página | `px-8 py-8` em desktop; `px-4 py-6` abaixo de `md` |

Espaço é o separador principal. Antes de pôr uma borda ou um divisor, tente resolver com espaçamento.

## 4. Formas e profundidade

| Elemento | Raio | Sombra |
|---|---|---|
| Botões e campos | `rounded-md` (6px) | nenhuma |
| Cartões | `rounded-lg` (8px) | `shadow-sm` ou só `border` (não os dois fortes) |
| Modais, popovers, menus | `rounded-lg` | `shadow-lg` |
| Selos e chips | `rounded-full` | nenhuma |

Sombra forte (`shadow-lg`) é só para o que flutua acima da página.

## 5. Ícones

- Só `lucide-react`. Tamanho 16px dentro de botões e texto, 20px na navegação, 24px em estados vazios.
- Botão só com ícone exige `aria-label` e tooltip.
- Onde a PRD usa emoji em rótulos de botão (📖, ✍️, 🗂️, 📓), use o ícone lucide equivalente.
  Emojis só aparecem quando são conteúdo (ex.: a régua 🟢🟡🔴 da correção de idiomas).

## 6. Responsividade (desktop-first)

A referência de design é o **desktop (1280px a 1440px)**. A tela é desenhada e validada primeiro no
desktop e depois adaptada para telas menores com as variantes `max-*` do Tailwind v4.

| Faixa | Variante | Comportamento |
|---|---|---|
| ≥ 1536px | `2xl:` (opcional) | conteúdo centralizado, largura máxima `max-w-screen-2xl` |
| 1024–1535px | (padrão) | **layout de referência**: barra lateral fixa + conteúdo |
| 768–1023px | `max-lg:` | barra lateral recolhe para ícones; grades de 3–4 colunas viram 2 |
| 360–767px | `max-md:` | barra lateral vira menu (`Sheet`); grades viram 1 coluna; tabelas viram listas; botões do rodapé de formulário ocupam a largura toda |

Regras:
- Escreva o estilo do desktop sem prefixo e ajuste para baixo com `max-lg:` e `max-md:`.
  Não misture `md:` e `max-md:` na mesma propriedade.
- A aplicação continua funcionando a partir de **360px**, sem rolagem horizontal.
- Em telas de toque, alvos clicáveis de no mínimo 44×44px (use `max-md:min-h-11`).
- O Admin pode exigir ≥ 1280px (NFR-015). Abaixo disso, mostre aviso de tela recomendada, sem quebrar.
