# Backend — Regras do Kofi CACD

Carregada pela skill `kofi-cacd` nas fases Design e Execute da `tlc-spec-driven`, quando a slice mexe
em endpoint, serviço, regra, banco, job ou integração. Siga também `docs/engenharia/padroes-de-codigo.md`
(principalmente a seção 8, **sem funções duplicadas**) e `docs/engenharia/bibliotecas.md`.

## Camadas: cada coisa tem um único lugar

```
packages/contracts/src/<dominio>.ts      schemas Zod de request, response, CSV e JSON do Gemini
packages/core/src/<dominio>/             regras PURAS (sem banco, rede ou Next) + testes
packages/core/src/formatacao/            datas, horas, moeda, CPF (compartilhado com front e e-mails)
packages/core/src/arvore/                montar árvore, ancestrais, descendentes, propagação
packages/core/src/erros.ts               ErroDominio + lista fechada de códigos
packages/db/src/consultas/<dominio>.ts   acesso ao banco (Prisma ou SQL), sem regra de negócio
packages/integracoes/<servico>/          clientes únicos de Asaas, Gemini, e-mail, storage
apps/web/servidor/<dominio>/             serviços: transação + core + consultas + integrações
apps/web/app/api/v1/**/route.ts          route handlers finos (HTTP ↔ serviço)
apps/worker/jobs/<dominio>.<acao>.ts     jobs pg-boss (chamam os mesmos serviços/consultas)
```

Dependências permitidas (o ESLint bloqueia o resto):
`route handler → servidor → (core, db/consultas, integracoes)` · `worker → (core, db/consultas, integracoes)` ·
`core → nada` · `contracts → zod`.

Os Server Components do front chamam os mesmos serviços de `apps/web/servidor/`. **Não existe uma
versão "para a página" e outra "para a API" da mesma operação.**

## Sem funções duplicadas

Antes de criar qualquer função, query, schema, job ou cliente externo:

1. **Procure** na camada correspondente (tabela acima) por nome e finalidade. Busque pelos verbos e
   substantivos prováveis: `calcular`, `nota`, `listar`, `questoes`, `formatar`, `moeda`.
2. Leia o `index.ts` do domínio: ele lista tudo o que o domínio oferece.
3. Se existir algo com a mesma finalidade: **reutilize**. Se a spec atual exige algo que falta:
   **estenda** (parâmetro ou variante), sem copiar. Nenhuma opção que nenhum critério pede.
4. Se não existir: crie na camada certa, com nome `verbo + objeto` em português, e exporte no `index.ts`.
5. Duplicação antiga, fora do que a slice toca: aponte no relatório, não unifique (mudanças cirúrgicas da tlc).

Sinais de duplicação que você deve evitar:
- Duas funções que calculam a mesma coisa com nomes diferentes (`calcularNota` e `obterPontuacao`).
- A mesma query Prisma escrita em dois serviços. Ela vai para `db/consultas`.
- A mesma regra no route handler e no job. Ela vai para `core` ou `servidor`.
- Um segundo cliente HTTP para o Asaas ou o Gemini. Use o de `packages/integracoes`.
- Um schema Zod redeclarado fora de `packages/contracts`.
- Formatação de data ou moeda feita à mão. Use `@kofi/core/formatacao`.

A CI roda `jscpd` (duplicação) e `knip` (código sem uso) contra problemas **novos**; os antigos ficam na
linha de base (`docs/engenharia/padroes-de-codigo.md` §8). Nunca apague código antigo só para o `knip` passar.

## Anatomia de um endpoint

```ts
// apps/web/app/api/v1/questoes/[id]/respostas/route.ts
export const POST = rotaAluno({
  limite: 'questoes:responder',                 // rate-limit (NFR-006)
  entrada: RespostaQuestaoReq,                   // @kofi/contracts
  saida: RespostaQuestaoRes,
  executar: ({ sessao, params, entrada }) =>
    responderQuestao({ usuarioId: sessao.usuarioId, questaoId: params.id, ...entrada }), // apps/web/servidor/questoes
});
```

- `rotaAluno` e `rotaAdmin` são os **dois únicos** wrappers de rota. Eles fazem autenticação,
  rate-limit, validação Zod de entrada e saída, tradução de `ErroDominio` para
  `{ erro: { codigo, mensagem } }` e log. Nenhuma rota repete essa lógica.
- O route handler não tem regra de negócio, `if` de plano nem acesso ao Prisma.
- O serviço chama `podeAcessar` (core) antes de qualquer conteúdo protegido. Sem direito: `ErroDominio('sem_acesso', { motivo })`,
  que vira 403 e abre o Modal de Destravamento no front. Registre `ponto_bloqueio` em `eventos_produto` quando aplicável.
- Login de aluno nunca acessa `/api/v1/admin/**`.

## Regras puras em `packages/core`

`podeAcessar`, faixas A–D, propagação da Base de Conhecimento, cronograma (segunda a segunda,
capacidade, continuação, "Ficou de fora"), nota +1/−0,25, benchmark e percentil, FSRS, parcelas com
override `.90`, upgrade proporcional, cotas da degustação.

- Cobertura ≥ 80% (NFR-012). Teste os casos de borda da PRD: 4 erros anulam 1 acerto, simulado em
  branco = 0, 12x com e sem `preco_12x_fixo_centavos`, upgrade com < 30 dias, nó reaberto reabre ancestrais.
- Limites vêm de `configuracoes` ou de `constantes.ts`, nunca soltos no código.

## Banco (Prisma 7 + PostgreSQL)

- `id` UUID v7 · dinheiro em centavos INTEGER · `TIMESTAMPTZ` · tudo escopado por `concurso_id`.
- Nomes de tabelas e colunas exatamente como na PRD (Parte 3, seção 3).
- Migrations: `prisma migrate dev --name <descricao>`, uma por PR, nunca editar migration da `main`.
- Árvore de assuntos: consulta recursiva (CTE) **só** em `db/consultas/arvore.ts`; manipulação em `core/arvore`.
- API devolve árvores planas (`id`, `pai_id`, `ordem`, `nivel_arvore`). O front monta a hierarquia.
- Operações em vários registros (Base de Conhecimento, cotas Free, importação de erros) em uma transação,
  com lock por usuário quando houver risco de corrida.
- Seeds determinísticos e reexecutáveis (upsert por `codigo`), lendo os arquivos do inventário da PRD (Parte 4).
- Busca: índice GIN com `unaccent`, a partir de 2 letras.
- Evite N+1. Pagine sempre (Admin: 50 por página).

## Datas e horas

- Banco em `TIMESTAMPTZ` (UTC). Regras de calendário (dia do cronograma, semana sábado→sábado, feriados)
  calculadas em `America/Sao_Paulo` com `@date-fns/tz`, por funções de `core/formatacao` e `core/cronograma`.
- Datas sem hora (`data_prova`, feriados, ausências) trafegam como `'AAAA-MM-DD'`. Momentos trafegam
  em ISO 8601 com fuso.

## Segurança e antipirataria (NFR-006/007/008, RN-038)

- **Questões:** lote paginado sem `gabarito`, `comentario_*`, alertas ou link da apostila. Esses campos só
  saem no `POST .../respostas`. Itens `cacd_oficial` no Free não enviam nem o enunciado.
- **Simulados:** `exclusiva_simulado = true` nunca em treino, busca ou cronograma. Gabarito só após `finalizada_em`.
- **Discursivas:** `rubrica_analitica_nc`, `avaliacao_linguistica_banca` e `cinco_versoes_ancora` nunca saem da API.
- **CPF e endereço:** AES-256-GCM (`node:crypto`) com `cpf_hash_busca`. Chave só em variável de ambiente.
- **Cartão:** nunca persistido nem logado.
- **Logs:** pino, sem dados pessoais, CPF, cartão, texto do aluno ou prompt. Mesmo filtro no Sentry.
- **Livro Vivo:** fingerprint invisível em toda renderização.

## Simulados (REQ-009, NFR-016)

- Iniciar turno grava `turnoN_expira_em = NOW() + 210 min` (hora do servidor).
- Aceita respostas até `expira_em + 5 s`. Job a cada 1 min encerra turnos vencidos.
- `UNIQUE (usuario_id, simulado_id)`. Nota calculada no core; resultado em até 5 s; benchmark enfileirado.
- Erros de pagantes vão para `caderno_erros`. Free não, mas pagamento posterior dispara importação retroativa.

## Asaas (REQ-011/012, NFR-014)

- Webhook: valida token → grava em `webhook_eventos` com `evento_id` único → confirma status na API do
  Asaas → ativa licença. Eventos fora de ordem não regridem status.
- Ativação enfileira jobs (importação retroativa, e-mail). Toda ativação é rastreável a um webhook.
- Arrependimento até 7 dias: estorno 100%, licença encerrada, volta ao Free com histórico.
- Conciliação diária no worker com alerta de divergência.

## Gemini (REQ-035/036, ADR-22)

- Cliente único em `packages/integracoes/gemini`. Flash para Idiomas/LIT, Pro para Discursivas, Context Caching.
- 4 camadas montadas no servidor; entrada do aluno delimitada por tags XML; saída com `responseSchema`
  validada pelo schema Zod de `contracts`.
- Valida tamanho (1.200 / 6.500). Verifica cota antes, debita depois do sucesso, em transação com lock.
- Timeout ou 503: até 2 retries com backoff, sem debitar cota; timeout total ≤ 45 s.
- Registra tokens e custo em `ia_interacoes_log`. Respeita alerta de US$ 5/dia e trava de US$ 15/dia.
- `.docx` gerado com `docx` a partir do banco, sem IA (RN-041).

## Worker (pg-boss)

- Jobs idempotentes (rodar duas vezes não duplica efeito). Nome da fila `dominio.acao`.
- Importações em lotes de 500, com prévia antes de confirmar (REQ-018).
- O job chama serviços e consultas existentes. Não reimplementa regra.

## Performance (NFR-002/003)

p95 ≤ 500 ms em leitura, ≤ 1 s em escrita, ≤ 300 ms para gravar resposta. 500 alunos simultâneos (100 em simulado).

## Design (fase da tlc) para backend

O `design.md` da feature traz:
- **Contrato:** os schemas Zod novos ou alterados em `packages/contracts`. Se outro dev consome esse
  contrato, ele aprova essa seção antes das Tasks (ver `docs/engenharia/colaboracao.md`).
- **Reuso:** a lista do que foi procurado e encontrado (funções, consultas, serviços, componentes) e
  o que será reutilizado ou estendido. Só depois, o que será criado e em qual camada.
- **Mecanismo de cada `Must never`:** por exemplo `podeAcessar` no serviço, paginação antipirataria,
  `evento_id` único no webhook, `expira_em` no servidor, debitar cota só após sucesso.
- **Migrations:** tabelas e colunas novas com os nomes da PRD.

## Antes de cada commit da slice

Além dos gates da tlc (`check_commit.py`): função nova exportada no `index.ts` do domínio; se o schema
mudou, migration nova e seed ajustado, com aviso ao outro dev.

## Não faça

- Regra de negócio em route handler, componente React ou job.
- Uma segunda função, query, schema ou cliente externo com a mesma finalidade de um que já existe.
- Pastas `utils/`, `helpers/` ou similares sem domínio.
- Gabarito antecipado, prompt, rubrica, âncora ou dado fiscal em claro para o navegador.
- Redis, vídeo/HLS, grupos ou qualquer item da Onda 2.
- Regras revogadas da v1 (+1/−1, multa de 20%, blur, bloqueio por nível, semana de segunda a sexta).
