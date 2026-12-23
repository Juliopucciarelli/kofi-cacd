# req-029-controle-acesso Design

**Spec**: `.specs/features/req-029-controle-acesso/spec.md`
**Status**: Draft
**Reviewed**: review.md
**Aprovado por Dev B**: 2026-12-23 - "Aceito como Dev B" (`erros.ts`, `RespostaErro`, `acesso_recusado`, `free_baralhos`, catálogo da UI e migration `2_reserva_cota_free`)

---

## Architecture Overview

Uma regra pura decide, um serviço aplica. As features de conteúdo carregam o item que vão entregar,
montam o recurso a partir da linha do banco e chamam o serviço antes de devolver qualquer campo do item.
O serviço lê as licenças, conta a cota sob lock quando o recurso tem cota, grava o consumo e, na recusa,
grava o evento e lança `ErroDominio('sem_acesso')`, que o `rotaAluno` traduz no 403 de ACESSO-38.

```mermaid
sequenceDiagram
    participant S as Serviço da feature (ex.: 006)
    participant G as servidor/acesso garantirAcesso
    participant DB as db/consultas/acesso
    participant C as core/acesso podeAcessar
    participant E as servidor/eventos registrarEvento
    S->>G: garantirAcesso({ usuarioId, recurso })
    G->>DB: listarLicencasAtivas(usuario, recurso.concursoId, agora)
    G->>C: podeAcessar({ licencas, recurso })
    alt decisão final (liberado sem cota, ou recusado)
        Note over G: segue com a decisão
    else { precisaConsumo: chave }
        G->>DB: lerConfiguracao(LIMITE_DA_COTA[chave])
        G->>DB: transação: pg_advisory_xact_lock(usuario|concurso|chave)
        G->>DB: lerConsumo(usuario, concurso, chave, recursoId, agora)
        G->>C: podeAcessar({ licencas, recurso, consumo })
        G->>DB: gravarConsumo (se liberado e ainda não contado)
    end
    alt recusado
        G->>E: registrarEvento('acesso_recusado', ponto_bloqueio)
        G-->>S: throw ErroDominio('sem_acesso', { motivo, ponto })
    else liberado
        G-->>S: ok (ou Reserva, para IA)
    end
```

Para IA (ACESSO-31, ACESSO-33) o serviço é `reservarCota`: o mesmo caminho, mas a linha entra com
`reservado_ate = agora + RESERVA_IA_SEG` e volta um objeto `Reserva` com `confirmar()` e `liberar()`.
Quem tem licença do módulo recebe `null` (nada a confirmar).

---

## Code Reuse Analysis

### Existing Components to Leverage

| Component | Location | How to Use |
| --- | --- | --- |
| `ErroDominio`, `CODIGOS_ERRO` | `packages/core/src/erros.ts` | Ganha o código `sem_acesso` (403, texto de ACESSO-38) |
| `rotaAluno` | `apps/web/servidor/rotas/rota.ts` | Já traduz `ErroDominio`; passa a copiar `motivo` e `ponto` dos `detalhes` só no `sem_acesso` |
| `RespostaErro` | `packages/contracts/src/erros.ts` | Ganha `motivo` e `ponto` opcionais |
| `lerConfiguracao` | `packages/db/src/consultas/configuracoes.ts` | Lê os limites `free_*` por concurso, com cache de 60 s |
| `registrarEvento` / `inserirEventoProduto` | `apps/web/servidor/eventos/registrar-evento.ts`, `packages/db/src/consultas/eventos.ts` | Grava `acesso_recusado` fora da transação; a falha vai ao Sentry (ACESSO-40). Ganha o campo opcional `pontoBloqueio` |
| `EVENTOS_PRODUTO` | `packages/contracts/src/eventos.ts` | Ganha `acesso_recusado` |
| `ESQUEMAS_CONFIGURACAO`, `PARAMETROS` do seed | `packages/contracts/src/configuracoes.ts`, `packages/db/src/seed/dados.ts` | Ganham `free_baralhos` (8, ACESSO-27); o seed é upsert por chave |
| `MENSAGENS` | `packages/ui/src/mensagens/catalogo.ts` | É um `Record` sobre `CodigoErro`: ganha `sem_acesso: daApi('sem_acesso')` |
| `obterPrisma` e `$transaction` | `packages/db/src/cliente.ts` | Transação curta com `pg_advisory_xact_lock`, no padrão de `consumirLimite` (SQL cru onde o Prisma não alcança) |

Procurado e não encontrado: nenhuma função de acesso, plano, licença ou cota existe em `core`, `db/consultas` ou `servidor` (busca por `acesso`, `licenca`, `assinatura`, `cota`, `consumo`). O schema tem contadores de degustação fora de `consumo_free` (`ia_idiomas_estado.interacoes_free_usadas` e `diagnostico_concluido`, `discursivas_submissoes.is_degustacao_free`): nenhum código os usa, e eles não decidem acesso (AD-010). O roteiro já põe as cotas em `consumo_free` (`docs/engenharia/roteiro-onda-1.md` §4, linha "Cotas em `consumo_free`"). O `servidor/acesso/decidir-acesso-pagina.ts` da `000b` decide só sessão e papel das páginas e não muda.

### Integration Points

| System | Integration Method |
| --- | --- |
| Features de conteúdo (`006`, `007b`, `008`, `009`, `010c`, `033`, `034`, `035a`, `036b`) | Chamam `garantirAcesso` ou `reservarCota` com o recurso montado pelos construtores de `servidor/acesso/recursos.ts` a partir da linha do item |
| Postgres | Lê `assinaturas`, `simulados_avulsos_comprados` + `pagamentos` + `simulados`; lê e grava `consumo_free`; grava `eventos_produto` |
| Modal de Destravamento (`011a`) | Lê `motivo` e `ponto` do 403 |

---

## Components

### core/acesso (regra pura)

- **Purpose**: Decidir liberado ou recusado, com o motivo, para um recurso, as licenças e o consumo.
- **Location**: `packages/core/src/acesso/` (`pode-acessar.ts`, `recursos.ts`, `produtos.ts`, `pode-acessar.test.ts`)
- **Interfaces**:
  - `podeAcessar(entrada: EntradaAcesso): DecisaoAcesso` - a matriz inteira e o único lugar que sabe se uma licença cobre o recurso (ACESSO-01 a ACESSO-37; ACESSO-41 vem filtrada antes). Ordem: recurso aberto → licença que cobre → `cacd_oficial` → (sem `consumo`: devolve `{ precisaConsumo: chave }`) → item já contado → limite. O serviço chama uma vez sem `consumo` e, só quando volta `precisaConsumo`, de novo sob lock com o consumo lido; nenhuma regra de cobertura é repetida fora daqui.
  - `chaveDaCota(recurso: Recurso): ChaveCota | null` - a chave de `consumo_free.recurso` (`apostila`, `questao_mesma_banca`, `questao_inedita`, `baralho`, `idiomas_teste_nivel:<FRENTE>`, `idiomas_rodada:<FRENTE>`, `discursiva`); `null` para recurso sem cota e para `cacd_oficial`. Usada por `podeAcessar`.
  - `TIPO_DA_COTA: Record<ChaveCota sem frente, 'free_apostilas' | 'free_questoes_mesma_banca' | 'free_questoes_inedita' | 'free_baralhos' | 'free_rodadas_idiomas_por_frente' | 'free_discursivas' | 'teste_nivel'>` - de onde vem o limite de cada chave; `teste_nivel` é a constante `TESTES_NIVEL_FREE_POR_FRENTE`, as outras são chaves de `configuracoes`, lidas pelo serviço com `lerConfiguracao(chave, concursoId)`.
  - `ehRecursoDeIa(recurso: Recurso): boolean` - rodada, Teste de Nível e correção de discursiva.
  - Constantes em `packages/core/src/constantes.ts`: `TESTES_NIVEL_FREE_POR_FRENTE = 1`, `RESERVA_IA_SEG = 120`.
- **Dependencies**: nenhuma (regra pura, roda também no navegador).
- **Reuses**: nada; o domínio é novo.

### db/consultas/acesso (banco)

- **Purpose**: Ler licenças e consumo e gravar consumo, sem regra de negócio.
- **Location**: `packages/db/src/consultas/acesso.ts` (+ `acesso.integration.test.ts`)
- **Interfaces**:
  - `listarLicencasAtivas(usuarioId, concursoId, agora): Promise<LicencasDoAluno>` - `assinaturas` com `status = 'ativa'`, `inicio_em <= agora`, `fim_em > agora` e o concurso (ACESSO-17); e os `simulado_id` de `simulados_avulsos_comprados` cujo simulado é do concurso e cujo pagamento é `confirmado` ou nulo (ACESSO-41).
  - `comLockDeCota(chave, fn)` - transação com `SELECT pg_advisory_xact_lock(hashtextextended($chave, 0))` e a função dentro.
  - `lerConsumo(tx, usuarioId, concursoId, chave, recursoId, agora): Promise<{ jaContado: boolean; contados: number }>` - conta as linhas com `reservado_ate IS NULL OR reservado_ate > agora`.
  - `gravarConsumo(tx, { usuarioId, concursoId, chave, recursoId, reservadoAte })` - `INSERT ... ON CONFLICT (usuario_id, concurso_id, recurso, recurso_id) DO UPDATE SET reservado_ate = EXCLUDED.reservado_ate WHERE consumo_free.reservado_ate IS NOT NULL` (reaproveita só a linha de uma reserva do mesmo item; uma linha confirmada nunca volta a ser reserva), devolve o `id`.
  - `confirmarReserva(tx, id, agora): Promise<boolean>` - `UPDATE ... SET reservado_ate = NULL WHERE id = $1 AND reservado_ate > agora`; `false` quando a reserva já venceu.
  - `apagarReserva(id)` - `DELETE ... WHERE id = $1 AND reservado_ate IS NOT NULL`.
- **Dependencies**: `obterPrisma`.

### servidor/acesso (serviço)

- **Purpose**: Aplicar a decisão numa requisição: licenças, lock, consumo, evento e erro.
- **Location**: `apps/web/servidor/acesso/garantir-acesso.ts`, `apps/web/servidor/acesso/recursos.ts` (+ `garantir-acesso.integration.test.ts`)
- **Interfaces**:
  - `garantirAcesso({ usuarioId, recurso, agora? }): Promise<void>` - lança `ErroDominio('sem_acesso', { motivo, ponto })`; recurso de IA aqui é erro de programação (`Error`). O concurso é `recurso.concursoId`, nunca um parâmetro solto.
  - `garantirAcessoLote({ usuarioId, recursos, agora? }): Promise<{ liberados: Recurso[]; trancados: { recurso: Recurso; motivo: MotivoRecusa }[] }>` - ACESSO-42: não lança; agrupa os recursos por chave de cota, toma um lock por chave (em ordem alfabética da chave, para dois lotes nunca travarem um ao outro), decide item a item na ordem do lote e grava os liberados; com algum trancado, grava um só `acesso_recusado` com o `ponto` e os motivos. `garantirAcesso` é o lote de um item que lança quando o item volta trancado, então a regra mora num lugar só.
  - `reservarCota({ usuarioId, recurso, agora? }): Promise<Reserva | null>` - só recurso de IA; `Reserva = { confirmar(): Promise<void>; liberar(): Promise<void> }`. `confirmar()` roda sob o mesmo lock da chave: com a reserva valendo, confirma; vencida, reconta e confirma só se houver vaga; sem vaga, lança `ErroDominio('sem_acesso', { motivo: 'cota_free_esgotada' })` e quem chama descarta o resultado da IA, sem entregá-lo.
  - `recursos.ts`: construtores tipados pela linha do Prisma (`recursoDaQuestao(questao)`, `recursoDaApostila(conteudo)`, `recursoDoSimulado(simulado)`, `recursoDoDossie(dossie)`, `recursoDoBaralho(assunto)`, ...) para a origem, o nível, `simulado_free`, `amostra_free` e o `concurso_id` virem da linha, nunca digitados por quem chama. Os recursos abertos e os de IA recebem o `concursoId` do item que os originou.
  - O `id` de um item de IA é o id que a feature de IA grava para aquele pedido e reusa no retry da mesma chave de idempotência (`discursivas_submissoes.id` gerado uma vez por `chave_idempotencia`; na rodada de Idiomas, o id do pedido definido pela `035a`). O mesmo id repetido nunca conta duas vezes: `uq_consumo_free_item` e o `WHERE` do `ON CONFLICT`.
- **Dependencies**: `core/acesso`, `db/consultas/acesso`, `lerConfiguracao`, `registrarEvento`.

---

## Data Models

```typescript
// packages/core/src/acesso/recursos.ts
type Frente = 'ING' | 'ESP' | 'FR' | 'LIT';
// Todo recurso leva também `concursoId: string`, o do item (omitido abaixo).
type Recurso =
  | { tipo: 'raio_x' | 'bibliografias' | 'incidencia' | 'cronograma' | 'meu_caderno' | 'caderno_erros_treino' }
  | { tipo: 'apostila'; id: string }
  | { tipo: 'questao'; id: string; origem: 'cacd_oficial' | 'mesma_banca' | 'inedita' }
  | { tipo: 'treino_livre' }
  | { tipo: 'baralho'; id: string } // assunto_id do subtópico
  | { tipo: 'dossie'; id: string; amostraFree: boolean }
  | { tipo: 'idiomas_teste_nivel' | 'idiomas_rodada'; frente: Frente; id: string }
  | { tipo: 'idiomas_relatorio'; frente: Frente }
  | { tipo: 'discursiva_correcao'; id: string } // id da submissão
  | { tipo: 'simulado'; id: string; nivel: 'iniciante' | 'avancado'; simuladoFree: boolean }
  | { tipo: 'erros_simulado_caderno'; simuladoId: string; nivel: 'iniciante' | 'avancado' };

interface LicencasDoAluno {
  produtos: { codigo: string; escopoExtra: string | null }[]; // códigos desconhecidos são ignorados
  simuladosComprados: string[];
}
type MotivoRecusa = 'plano' | 'cota_free_esgotada' | 'cacd_oficial';
type DecisaoAcesso =
  | { permitido: true; contar: boolean }
  | { permitido: false; motivo: MotivoRecusa }
  | { precisaConsumo: ChaveCota }; // só quando `consumo` não veio e o recurso depende da cota
interface EntradaAcesso {
  licencas: LicencasDoAluno;
  recurso: Recurso;
  consumo?: { jaContado: boolean; contados: number; limite: number };
}
```

`ponto` (ACESSO-38, ACESSO-39) é `recurso.tipo`. A cortesia (ACESSO-18) não precisa de ramo: a consulta não filtra `cortesia`.

**Migration** `2_reserva_cota_free`: `ALTER TABLE consumo_free ADD COLUMN reservado_ate TIMESTAMPTZ NULL`. Escolha do dono na abordagem: "Lock curto + reserva com prazo (Recomendado)". Linha com `reservado_ate` nulo é consumo confirmado; com data futura, reserva valendo; com data passada, reserva vencida, que não conta.

---

## Error Handling

- Ordem no serviço: licenças → chave da cota → (lock → consumo → decisão → gravação) → commit → só então o evento e o `throw`. O evento fica fora da transação, como o `registrarEvento` já faz, para uma falha dele não desfazer nada nem mudar a resposta (ACESSO-40).
- `rota.ts:99`: no `ErroDominio` com código `sem_acesso`, o corpo leva `motivo` e `ponto` lidos de `detalhes` e validados por `RespostaErro`; nenhuma outra chave de `detalhes` sai na resposta.
- `Reserva.liberar()` é chamada pelo serviço de IA no `catch` da chamada; `confirmar()` depois do sucesso. Uma reserva sem nenhum dos dois vence sozinha em `RESERVA_IA_SEG`.

---

## Must never

| # | Mechanism |
| --- | --- |
| N1 | `podeAcessar` é o único lugar com a matriz, com `switch` exaustivo sobre `recurso.tipo` (o TypeScript falha se um tipo ficar sem ramo). As licenças chegam já filtradas por status, vigência e concurso no SQL de `listarLicencasAtivas`, e a compra unitária só com pagamento confirmado ou nulo. As features chamam `garantirAcesso` antes de entregar o item, e o recurso vem da linha do banco pelos construtores de `recursos.ts` |
| N2 | `pg_advisory_xact_lock` por usuário, concurso e chave antes de contar; contagem e inserção na mesma transação; `uq_consumo_free_item` impede o mesmo item duas vezes; a chave e o `WHERE` levam o `concurso_id`; a gravação só acontece com `permitido && contar`, e `contar` é falso quando uma licença cobre o módulo; reserva de IA com `reservado_ate`, apagada na falha e sem efeito depois de vencida; `confirmar()` sob o mesmo lock, recontando quando a reserva venceu; o concurso vem da linha do item (`recurso.concursoId`), nunca de um parâmetro separado |
| N3 | Em `podeAcessar`, o ramo `cacd_oficial` vem antes de qualquer ramo de cota e recusa sem licença de questões; `chaveDaCota` devolve `null` para `cacd_oficial`, então nada é gravado |
| N4 | Em `podeAcessar`, `consumo.jaContado` libera antes do teste de limite, sem olhar licença; `consumo_free` não é apagado por esta feature, exceto a reserva da própria chamada de IA que falhou (`DELETE ... AND reservado_ate IS NOT NULL`) |

---

## Risks & Concerns

| Concern | Location (file:line) | Impact | Mitigation |
| --- | --- | --- | --- |
| `rotaAluno` descarta `detalhes` do `ErroDominio` | `apps/web/servidor/rotas/rota.ts:99` | O modal não saberia o motivo nem o ponto | S1 estende a tradução só para `sem_acesso`, com teste de que outras chaves de `detalhes` não saem |
| Quem chama passa origem, nível ou `amostra_free` errados | features de conteúdo | Liberaria conteúdo pago | Construtores em `servidor/acesso/recursos.ts` tipados pela linha do Prisma |
| `catalogo.ts`, `erros.ts`, `contracts` e o seed também mudam no PR aberto da `000b` | `packages/ui/src/mensagens/catalogo.ts`, `packages/core/src/erros.ts` | Conflito no merge | Rebase desta branch na `main` depois do merge da `000b`, antes do PR |
| A coluna nova não existe na base `kofi` | `packages/db/prisma/migrations/` | O app local quebra ao gravar consumo | `migrate deploy` na `kofi` só com pedido explícito do dono; os testes usam `kofi_test` |
| Produto de código desconhecido em `assinaturas` | `planos_precos.produto_codigo` | Não libera nada | Ignorado de propósito; o Admin só cria os 12 códigos da PRD |

---

## Tech Decisions

| Decision | Choice | Rationale |
| --- | --- | --- |
| Lock da cota | `pg_advisory_xact_lock(hashtextextended('usuario|concurso|chave', 0))` | Serializa só a mesma cota do mesmo aluno, sem prender linha de outra tabela; uma colisão de hash só serializa a mais |
| Reserva de IA | coluna `reservado_ate`, prazo `RESERVA_IA_SEG = 120` | Escolha do dono; 120 s cobre com folga o timeout total de 45 s da IA (`backend.md`) mais a montagem do prompt; a confirmação tardia é tratada em `Reserva.confirmar()` |
| Fonte das cotas | `consumo_free` é o único contador que decide a degustação (AD-010) | Uma fonte só; os contadores de `ia_idiomas_estado` e `discursivas_submissoes` podem informar, nunca decidir |
| Atributos do recurso | vêm da linha carregada por quem chama, via construtores tipados | Evita uma segunda leitura do mesmo item e mantém `podeAcessar` puro |
| Teste de Nível do Free | constante `TESTES_NIVEL_FREE_POR_FRENTE = 1` | A PRD fixa "Teste + 3"; o 3 já está em `configuracoes` |
