# Padrões de Código e Boas Práticas — Kofi CACD

Vale para frontend, backend e worker. Os dois agentes (Claude Code e Antigravity) seguem este arquivo.

**Este arquivo complementa os `coding-principles.md` da `tlc-spec-driven`; não os substitui.** A tlc decide
**quanto** mudar (simplicidade, nada além do pedido, mudanças cirúrgicas, integridade dos testes). Este
arquivo decide **como** o código novo é escrito e **onde** ele fica. Leia os dois antes de implementar.

## 0. Escopo

- Estes padrões valem para o código **criado ou alterado** na slice.
- Código antigo fora do padrão: aponte no relatório da slice, não reescreva. Corrigir é uma feature ou um
  `chore` separado, pedido pelo dev.
- Não crie nada antes de a spec precisar (função, componente, constante, configuração).

## 1. TypeScript

- `strict: true` e `noUncheckedIndexedAccess: true` no `tsconfig` base.
- Proibido `any`. Para dado desconhecido, use `unknown` e valide com Zod.
- Proibido `@ts-ignore`. Se for inevitável, use `@ts-expect-error` com o motivo **e um REQ, ID de
  critério ou link de issue na mesma linha** (`// @ts-expect-error QUEST-03 tipo do SDK incompleto`).
  O `check_commit.py` da tlc recusa supressões sem isso.
- Evite `!` (non-null assertion). Trate o caso nulo ou valide antes.
- Tipos que cruzam front e back vêm de `packages/contracts` (`z.infer<typeof Schema>`). Não redeclare.
- Prefira `type` a `interface`, exceto quando precisar de extensão por declaração.
- Use union de literais (`'iniciante' | 'avancado'`) em vez de `enum` do TypeScript.

## 2. Nomes

| O quê | Padrão | Exemplo |
|---|---|---|
| Identificadores de domínio | português, sem acento, camelCase | `calcularNotaSimulado`, `podeAcessar` |
| Funções | verbo no infinitivo + objeto | `listarQuestoesDaSessao`, `formatarMoeda` |
| Booleanos | prefixo `esta`, `tem`, `pode`, `deve` | `estaBloqueado`, `temLicencaAtiva` |
| Componentes React | PascalCase em português | `CartaoProduto`, `CampoData` |
| Hooks | `use` + nome | `useFeedback`, `useCronometroTurno` |
| Constantes | UPPER_SNAKE_CASE | `LIMITE_CARACTERES_DISCURSIVA` |
| Arquivos | kebab-case | `cartao-produto.tsx`, `calcular-nota.ts` |
| Tabelas e colunas | exatamente como na PRD | `realizacoes_simulado.turno1_expira_em` |

Termos técnicos consagrados podem ficar em inglês (`id`, `slug`, `token`, `webhook`, `props`).

## 3. Funções

- **Uma função, uma finalidade.** Se o nome precisa de "e" (`validarESalvar`), divida.
- Até ~40 linhas. Passou disso, extraia partes com nomes claros.
- Até 3 parâmetros. Acima disso, receba um objeto nomeado.
- Retorno antecipado (`early return`) em vez de `if` aninhado.
- Funções puras sempre que possível. Efeitos colaterais (banco, rede, e-mail) ficam nas camadas de
  serviço e integração, nunca escondidos em utilitários.
- **Antes de criar qualquer função, procure se já existe uma com a mesma finalidade** (ver seção 8).
- Simplicidade, abstrações e tratamento de erro "por precaução": siga a tlc (`coding-principles.md`).
  Uma função usada em um lugar só não ganha camada de abstração extra.

## 4. Números mágicos e textos fixos

- Limites de negócio (cotas, tetos de IA, mínimo do benchmark, cortes A–D) vêm da tabela
  `configuracoes` (REQ-026) ou de `packages/core/src/constantes.ts`. Nunca escreva `30`, `240`, `1200`
  soltos no código.
- Textos de interface vêm do catálogo de mensagens do front (`front-feedback.md` na skill `kofi-cacd`).

## 5. Erros

- Erros de negócio usam a classe única `ErroDominio(codigo, detalhes?)` de `packages/core/src/erros.ts`.
  O `codigo` vem de uma lista fechada (`'cota_free_esgotada'`, `'simulado_ja_realizado'` etc.).
- A API traduz `ErroDominio` para `{ erro: { codigo, mensagem } }` em um único lugar.
- Nunca engula erro (`catch {}`) nem faça `catch` só para logar e seguir em frente.
- Erros inesperados sobem até o handler global, que loga com pino e envia ao Sentry.

## 6. Comentários e rastreabilidade

- Comente o **porquê**, não o **o quê**.
- Ao implementar uma regra da PRD, cite o identificador: `// RN-013: +1,00 acerto, -0,25 erro`.
- Proibido código comentado. O histórico fica no Git.
- `TODO` só com responsável e REQ: `// TODO(dev-a) REQ-025: gráfico de churn`.

## 7. Imports, exports e formatação

- Alias absolutos (`@kofi/core`, `@kofi/ui`, `@kofi/contracts`, `@kofi/db`, `@/` dentro do app).
- Sem `export default`, exceto onde o Next.js exige (`page.tsx`, `layout.tsx`, `route.ts`).
- Cada pasta de domínio tem um `index.ts` que exporta o que é público. Importe do `index`, não de arquivos internos.
- Prettier formata, ESLint (config do Next + `typescript-eslint` strict) valida. Desativar uma regra
  (`eslint-disable`) exige o motivo e um REQ, ID de critério ou link de issue na mesma linha.
- Respeite as camadas: `packages/core` não importa `db`, `ui` nem `next`; `packages/ui` não importa `db`.
  O ESLint (`no-restricted-imports`) bloqueia isso.

## 8. Sem funções duplicadas

Antes de escrever uma função, componente, hook, schema ou query:

1. Procure por nome e por finalidade nas pastas da camada certa (tabela abaixo), com busca por verbos
   e substantivos prováveis (ex.: `formatar`, `moeda`, `centavos`).
2. Se existir algo com a mesma finalidade, **reutilize**. Se faltar algo que **a spec atual exige**,
   estenda (novo parâmetro ou variante), sem copiar. Não acrescente opções que nenhum critério pede.
3. Se não existir, crie **na camada certa** e exporte no `index.ts` do domínio, para que o próximo encontre.
4. Encontrou duplicação **antiga**, fora do que a slice toca? Aponte no relatório. Não unifique por conta própria.

| Finalidade | Onde fica (único lugar) |
|---|---|
| Regra de negócio pura e cálculos | `packages/core/src/<dominio>/` |
| Formatação de data, hora, moeda, CPF | `packages/core/src/formatacao/` (usado no front, back e e-mails) |
| Árvore de assuntos (montar, ancestrais, propagar) | `packages/core/src/arvore/` |
| Consultas ao banco | `packages/db/src/consultas/<dominio>.ts` |
| Orquestração (transação + core + db + integrações) | `apps/web/servidor/<dominio>/` |
| Clientes externos (Asaas, Gemini, e-mail, storage) | `packages/integracoes/<servico>/` |
| Schemas de API, CSV e JSON | `packages/contracts/src/` |
| Componentes visuais | `packages/ui` (genéricos) ou `_componentes/` da feature (específicos) |
| Jobs | `apps/worker/jobs/<dominio>.<acao>.ts` |

Proibido criar pastas genéricas como `utils/`, `helpers/` ou `lib/misc`. Todo utilitário tem domínio e nome.

A CI roda `jscpd` (código duplicado) e `knip` (exports e arquivos sem uso) para barrar **problemas novos**.
Se o repositório já tiver problemas antes de uma feature, eles entram como linha de base: um PR `chore`
separado, aprovado pelo dev, lista os itens existentes no `ignore` do `knip.json` e do `.jscpd.json`, cada
um com o motivo. O agente nunca apaga código antigo só para o `knip` passar (regra da tlc).

## 9. Assíncrono

- Sempre `await` ou trate a Promise. O ESLint (`no-floating-promises`) bloqueia o resto.
- Operações independentes em `Promise.all`.
- Timeouts explícitos em toda chamada externa (Asaas, Gemini, e-mail).

## 10. Testes

Como testar, quando e com que integridade é regra da tlc (`coding-principles.md`, `tasks.md`) e do
`## Testing` de `.specs/STATE.md`. O Kofi só acrescenta:

- Arquivo de teste ao lado do código: `calcular-nota.test.ts`.
- Nome com o ID do critério (exigência da tlc) seguido da descrição em português:
  `it('SIM-04 deve anular 1 acerto a cada 4 erros')`.
- Estrutura Preparar → Agir → Verificar.
- `packages/core`: cobertura ≥ 80% (NFR-012).

## 11. Dependências

- Só use bibliotecas listadas em `docs/engenharia/bibliotecas.md`.
- Para adicionar uma nova: justifique no PR, atualize `bibliotecas.md` e avise o outro dev.
