# Frontend — Regras do Kofi CACD

Carregada pela skill `kofi-cacd` nas fases Design e Execute da `tlc-spec-driven`, quando a slice mexe em tela.

| Tarefa | Referência |
|---|---|
| Cores, tipografia, espaçamento, ícones, responsividade | `front-design-system.md` |
| Criar componente, montar página, posicionar elementos, escolher entre cartão/lista/tabela, modais, divisores, abas | `front-componentes-e-layout.md` |
| Formulários, campos de data e hora, busca, filtros, listas e paginação | `front-formularios-e-buscas.md` |
| Mensagens de sucesso, erro, aviso, confirmação, estados vazios | `front-feedback.md` |
| Gráficos e árvores (Raio-X, seleção de assuntos, árvore do Admin) | `front-graficos-e-arvores.md` |

## As 10 regras que nunca mudam

1. **Telas são montadas com componentes.** A `page.tsx` só monta componentes. Antes de criar um,
   procure no catálogo (`front-componentes-e-layout.md`) e em `packages/ui`. Componentes do catálogo
   nascem quando a primeira spec precisa deles, nunca antes.
2. **Só tokens do design system.** Nada de hexadecimal, `p-[13px]` ou cor fora da paleta.
3. **Desktop-first e responsivo.** Desenhe para 1280–1440px e adapte para baixo com `max-lg:` e
   `max-md:`, funcionando a partir de 360px.
4. **Um único jeito de dar feedback:** `useFeedback()`, `<Aviso>`, erro de campo, `ModalConfirmacao`,
   `EstadoVazio`, `EstadoErro`. Textos vêm do catálogo de mensagens.
5. **Um único jeito de escolher data e hora:** `CampoData`, `CampoPeriodo`, `CampoHora`, `CampoDataHora`.
6. **Um único jeito de fazer formulário:** `react-hook-form` + schema Zod de `@kofi/contracts` + componentes `Campo*`.
7. **Gráficos só com os componentes `Grafico*` (recharts); árvores só com `ArvoreAssuntos` (headless-tree).**
8. **O servidor decide, a tela exibe.** Nunca calcule acesso, cota, preço, parcela, nota ou tempo
   restante no cliente. Use o que a API devolve.
9. **Nada sensível no navegador:** gabarito antes da resposta, prompt, rubrica, dado de cartão ou CPF
   em storage, URL ou log.
10. **Só bibliotecas de `bibliotecas.md`.**

## Onde fica cada coisa

```
apps/web/app/
  (publico)/                landing, termos, Central de Ajuda (sem login)
  (aluno)/<feature>/
    page.tsx                só monta componentes
    _componentes/           componentes específicos da feature
  admin/                    painel administrativo
packages/ui/src/
  primitivos/               shadcn/ui
  componentes/              componentes Kofi (catálogo)
  estilos/tokens.css        tokens do design system
  mensagens/catalogo.ts     todos os textos de feedback
packages/contracts/         schemas Zod (só importe)
packages/core/formatacao/   formatar data, hora, moeda, CPF (só importe)
```

Endpoints (`apps/web/app/api/**`), serviços, banco e `packages/core` seguem `backend.md`.

## Dados

- Server Components por padrão. Eles chamam os serviços de `apps/web/servidor/` (sem HTTP para o próprio app).
- `"use client"` só onde há interação.
- No cliente, leitura com polling e mutações via `@tanstack/react-query`, sempre pela função única
  `apiCliente` (trata erros, idempotência e tradução de `erro.codigo` para mensagem).
- Estado de busca, filtros, abas e paginação na URL com `nuqs`.

## Regras específicas da PRD

- **Bloqueio Free:** item travado mostra `Cadeado` e abre `ModalDestravamento`. O servidor nem envia o
  conteúdo; não esconda com CSS. Pós-simulado Free sem blur (RN-005).
- **Questões:** gabarito e comentários só chegam na resposta do `POST .../respostas`. Não pré-carregue.
- **Simulado:** cronômetro calculado a partir do `expira_em` do servidor, corrigido pela diferença de
  relógio; autosave a cada clique; fila local (IndexedDB) se a rede cair; tela de descanso entre turnos.
- **IA (Idiomas e Discursivas):** envie só `{ resposta_aluno }`; contador de caracteres (1.200 / 6.500);
  em erro, mantenha o texto digitado.
- **Livro Vivo:** Markdown com `rehype-sanitize`, mantendo a marca de fingerprint do servidor; sem download.
- **Checkout:** botão pagar desabilitado até o aceite jurídico; dados de cartão nunca em storage ou log.
- **Terminologia:** nunca exiba "Alice", "Elora", "nós", "folhas", "Atlas" ou "Âncoras" ao aluno.
- **Textos literais da PRD** ("Recalcular rota de hoje sem dívida" etc.) vão para o catálogo de mensagens como estão.

## Qualidade

- Acessibilidade WCAG 2.1 AA: contraste, teclado, foco visível, `aria-label` em botões só com ícone.
- Performance: LCP ≤ 2,5 s e INP ≤ 200 ms (NFR-001). `next/image`, `next/font`, import dinâmico em
  gráficos e editores, virtualização em listas longas.
- Testes, nomes de teste e gates: seguem a `tlc-spec-driven` e o `## Testing` de `.specs/STATE.md`
  (ver `processo-tlc.md` §6). Fluxos críticos com Playwright.

## Design (fase da tlc) para telas

O `design.md` da feature lista, para cada tela:
- Os componentes do catálogo que serão usados e os **novos** (com a justificativa de por que nenhum
  existente serve).
- O canal de feedback de cada mensagem (`front-feedback.md`) e as novas chaves do catálogo.
- Os estados: carregando, vazio, erro, bloqueado (Free) e sem permissão.
- Os endpoints e schemas de `packages/contracts` que a tela consome.

## Não faça

- Itens da Onda 2 (vídeo, grupos, Corpo/Foco).
- Criar um segundo componente para algo que já existe no catálogo.
- Importar `sonner`, `recharts`, `react-day-picker` ou `@headless-tree/*` fora dos componentes Kofi que os encapsulam.
