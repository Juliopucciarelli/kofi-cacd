# Formulários, Datas e Horas, Buscas, Filtros e Listas

## 1. Formulários

**Montagem (sempre igual)**
```tsx
const form = useForm<SalvarNotaReq>({
  resolver: zodResolver(SalvarNotaReq),   // mesmo schema do backend, de @kofi/contracts
  mode: 'onTouched',
  defaultValues: { texto_md: '' },
});

<Formulario form={form} aoEnviar={salvar}>
  <GrupoCampos titulo="Nota">
    <CampoTextoLongo nome="texto_md" rotulo="Sua nota" limite={2000} />
  </GrupoCampos>
  <RodapeFormulario rotuloEnviar="Salvar nota" aoCancelar={fechar} />
</Formulario>
```
- Só `react-hook-form` + `zodResolver`. O schema vem de `packages/contracts`, nunca é escrito de novo no front.
- Mensagens de validação do Zod em português, definidas no próprio schema ou no mapa de erros global.
- Sempre os componentes `Campo*`. Nunca `<input>` cru.

**Rótulos e ajuda**
- Rótulo sempre visível, acima do campo. **Placeholder não substitui rótulo** (use só para exemplo de formato).
- Como quase todos os campos são obrigatórios, marque os opcionais com "(opcional)".
- Texto de ajuda abaixo do rótulo, em `text-meta text-texto-secundario`.
- Campos com limite mostram contador (`1.050 / 1.200`), que fica `aviso` a 90% e `perigo` no limite.

**Validação e erros**
- Valida ao sair do campo (`onTouched`) e no envio.
- Erro aparece **abaixo do campo**, em `perigo`, com ícone e frase que diz como corrigir
  ("Informe um CPF com 11 dígitos").
- No envio com erro, o foco vai para o primeiro campo inválido.
- Erros do servidor com campo (`detalhes.campo`) vão para o campo certo; os outros, para o `useFeedback().erro`.
- Não desabilite o botão de enviar por causa de validação. Desabilite só durante o envio.

**Envio**
- Durante o envio: botão com spinner, "Salvando…", desabilitado (evita duplo clique), com chave de idempotência.
- Sucesso: toast de sucesso + fechar o modal ou redirecionar. Não deixe o usuário na dúvida.
- Formulário alterado e não salvo: confirmar antes de sair da página ou fechar o modal.
- Enter envia formulários de uma linha; em `CampoTextoLongo`, Enter quebra linha.

**Layout**
- Uma coluna é o padrão. Dois campos lado a lado só quando são parte da mesma informação (CEP + número,
  data + hora). Abaixo de `md`, tudo em uma coluna.
- Seções com `GrupoCampos` (título h3), separadas por `gap-8`.
- Em modal, o primeiro campo recebe foco ao abrir.

**Qual campo de escolha usar**
| Opções | Componente |
|---|---|
| Sim/não com efeito imediato (configuração) | `CampoInterruptor` |
| Sim/não dentro de formulário com botão Salvar | `CampoCheckbox` |
| 2 a 4 opções exclusivas | `CampoRadio` (todas visíveis) |
| 5 a 15 opções | `CampoSelecao` |
| Mais de 15, ou lista vinda do banco | `CampoSelecao` com busca (combobox) |
| Lista do banco grande demais para ir inteira ao navegador (centenas de itens) | `CampoAutocompletar`: o servidor filtra pelo texto e devolve no máximo 20, em ordem; editar o texto depois da escolha limpa o valor (req-019d, subtópico da "Nova apostila") |
| Vários itens de uma hierarquia (assuntos) | `ArvoreAssuntos` com checkboxes |

**Campos com máscara** (via `react-number-format`): `CampoCPF` (000.000.000-00), `CampoCEP` (00000-000),
`CampoTelefone` ((00) 00000-0000), `CampoMoeda` (R$, guarda **centavos inteiros**), `CampoPercentual`
(até 2 casas, `7,25 %`, guarda **pontos-base inteiros**: 725). Campo vazio guarda `null`.

## 2. Datas e horas (componente único em toda a aplicação)

Use **somente** estes quatro componentes, de `packages/ui/src/componentes/data-hora/`:

| Componente | Para | Valor enviado à API |
|---|---|---|
| `CampoData` | um dia (data da prova, feriado, ausência) | `'2027-01-15'` (string, sem hora) |
| `CampoPeriodo` | intervalo de dias (filtros, ausências longas) | `{ inicio: '2027-01-15', fim: '2027-01-20' }` |
| `CampoHora` | horário isolado | `'14:30'` |
| `CampoDataHora` | momento exato (publicação agendada, validade de voucher) | ISO 8601 com fuso: `'2027-01-15T14:30:00-03:00'` |

Comportamento padrão de todos:
- Base: shadcn `Calendar` (`react-day-picker` v9) dentro de `Popover`, com `date-fns` e locale `ptBR`.
- Aceita **digitar** (`dd/mm/aaaa`, `hh:mm`) ou escolher no calendário.
- Semana começa na **segunda-feira**. Formato 24 h. Intervalo padrão de minutos: 5.
- Fuso sempre `America/Sao_Paulo` (`@date-fns/tz`), qualquer que seja o fuso do computador do aluno.
- Props comuns: `minimo`, `maximo`, `diasDesabilitados` (ex.: feriados), `permitirLimpar`.
- Proibido: `<input type="date">` nativo, outro date picker, `new Date('2027-01-15')` para data sem
  hora (vira o dia anterior em UTC-3).

Exibição (sempre pelas funções de `@kofi/core/formatacao`):
| Função | Saída |
|---|---|
| `formatarData` | `15/01/2027` |
| `formatarDataExtenso` | `15 de jan. de 2027` |
| `formatarHora` | `14:30` |
| `formatarDataHora` | `15/01/2027 às 14:30` |
| `formatarRelativo` | `há 3 dias`, `em 2 horas` (só em notificações e históricos) |

## 3. Busca

Use sempre o componente `BarraBusca`:
- Busca a partir de **2 letras** (PRD), com espera de **300 ms** após a última tecla.
- Ignora acentos e maiúsculas (o servidor usa `unaccent`).
- O termo fica na URL (`?q=`) via `nuqs`, para poder voltar e compartilhar.
- Ícone de lupa à esquerda, botão "Limpar" (X) à direita quando há texto; Esc também limpa.
- Mostra o número de resultados ("38 subtópicos encontrados") e destaca o termo nos resultados.
- Sem resultado: `EstadoVazio` com o termo buscado e uma saída ("Limpar busca").
- Atalho `/` foca a busca da página.

## 4. Filtros

Use sempre `BarraFiltros`, logo abaixo da busca:
- Filtros aplicam na hora (sem botão "Aplicar"), exceto em `PainelLateral` abaixo de `md`.
- Filtros ativos aparecem como `ChipFiltro` removíveis + link "Limpar filtros".
- Todo filtro fica na URL via `nuqs`.
- Ordem: busca → filtros mais usados → "Mais filtros" (abre `PainelLateral`).
- Filtros do Banco de Questões seguem a PRD (frente, subtópico, ano, tipo, situação, origem, classificação).

## 5. Listas e paginação

| Contexto | Padrão |
|---|---|
| Admin | `TabelaDados` com `Paginacao` de **50 por página** (PRD) e ordenação por coluna, **feitas no servidor** |
| Aluno, até ~100 itens | `ListaItens` completa |
| Aluno, mais de ~100 itens (Raio-X, Caderno de Erros) | `ListaItens` com virtualização (`@tanstack/react-virtual`) |
| Aluno, feed (notificações, histórico) | botão "Carregar mais" |

- **Filtrar, buscar, ordenar e contar são regras: rodam no servidor**, onde os testes alcançam
  (regra da tlc). A `TabelaDados` usa ordenação e paginação manuais (`manualSorting`, `manualPagination`).
  O navegador nunca filtra ou ordena dados de negócio.
- A ordenação padrão de cada lista é explícita e aparece na tela ("Mais recentes primeiro").
- Página, ordenação e filtros ficam na URL.
- Item de lista: título à esquerda, metadados abaixo em `texto-secundario`, status (`Selo`) e ação à direita.
- Ação principal do item no clique da linha; ações secundárias no `MenuAcoes` da linha.
