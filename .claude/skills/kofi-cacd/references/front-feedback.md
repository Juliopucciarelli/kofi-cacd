# Padrão Único de Mensagens de Feedback

Toda mensagem ao usuário passa por **um destes 6 canais**, sempre pelos mesmos componentes.
Proibido criar outro jeito (alert do navegador, texto solto em vermelho, toast de outra biblioteca).

## 1. Qual canal usar

| Situação | Canal | Componente |
|---|---|---|
| Resultado de uma ação que o usuário acabou de fazer (salvou, copiou, enviou) | **Toast** | `useFeedback()` |
| Erro em um campo de formulário | **Erro de campo** | embutido nos `Campo*` |
| Situação que continua valendo enquanto o usuário está na tela (licença expira em 7 dias, alerta legislativo, cota da degustação) | **Aviso fixo** | `<Aviso>` |
| Pedir confirmação antes de ação destrutiva, irreversível ou financeira | **Confirmação** | `ModalConfirmacao` |
| Lista ou área sem conteúdo | **Estado vazio** | `<EstadoVazio>` |
| Falha ao carregar uma área da tela | **Estado de erro** | `<EstadoErro>` com "Tentar novamente" |

## 2. Toast — `useFeedback()`

```ts
const feedback = useFeedback();
feedback.sucesso('nota_salva');                       // chave do catálogo
feedback.erro('falha_rede', { acao: { rotulo: 'Tentar novamente', aoClicar: reenviar } });
feedback.desfazivel('nota_excluida', { aoDesfazer: restaurar });
```

- Implementado sobre `sonner`. **Nenhum outro arquivo importa `sonner` diretamente.**
- Posição: canto inferior direito no desktop; inferior, largura toda, abaixo de `md`.
- Duração: sucesso e informação 4 s; aviso 6 s; erro fica até o usuário fechar.
- No máximo 3 visíveis. Mensagem igual repetida não empilha.
- Não use toast para erro de validação, nem para algo que o usuário precisa ler com calma.
- Ação reversível: execute e ofereça "Desfazer" no toast, em vez de pedir confirmação antes.
- Acessível: `role="status"` (sucesso/info) e `role="alert"` (erro).

## 3. Aviso fixo — `<Aviso>`

```tsx
<Aviso tipo="aviso" titulo="Sua licença termina em 7 dias" acao={{ rotulo: 'Renovar', href: '/assinatura' }}>
  Licença anual ativa até 28/12/2026, sem renovação automática.
</Aviso>
```
- Tipos: `informacao`, `sucesso`, `aviso`, `perigo`. Ícone + título + texto + até 1 ação.
- Fica no topo da área a que se refere (página, seção ou questão), nunca solto no meio do conteúdo.
- Pode ser dispensável (`dispensavel`), e a dispensa é lembrada pelo servidor quando fizer sentido.

## 4. Catálogo de mensagens

Todos os textos ficam em `packages/ui/src/mensagens/catalogo.ts`, por chave:

```ts
export const MENSAGENS = {
  nota_salva:           { tipo: 'sucesso', texto: 'Nota salva no Meu Caderno.' },
  falha_rede:           { tipo: 'erro', titulo: 'Sem conexão', texto: 'Verifique sua internet e tente novamente.' },
  cota_free_esgotada:   { tipo: 'aviso', texto: 'Você usou todas as questões da degustação gratuita.' },
  ia_indisponivel:      { tipo: 'erro', texto: 'Tente novamente em instantes. Seu texto foi mantido.' },
  // ...
} as const;
```
- Os **códigos de erro da API** (`erro.codigo`) têm a mesma chave no catálogo. Uma função única,
  `mensagemDoErro(erro)`, traduz qualquer erro da API em mensagem. Código desconhecido cai em
  `erro_inesperado`.
- Textos literais da PRD entram no catálogo exatamente como estão escritos.
- Nenhum componente escreve texto de feedback direto no JSX.

## 5. Como escrever mensagens

- Português do Brasil, frases curtas, voz ativa, tratando o aluno por "você".
- Estrutura: **o que aconteceu + o que fazer agora** ("Não foi possível salvar. Tente novamente.").
- Sucesso diz o resultado concreto ("Bateria de 20 questões criada."), não só "Sucesso!".
- Sem códigos técnicos, sem "erro 500", sem culpar o usuário, sem excesso de exclamação.
- Valores formatados (`R$ 1.000,00`, `15/01/2027`).
- Na mensagem de bloqueio comercial, o tom é convite, não punição (PRD: "sem pressão").

## 6. Estados vazio e de erro

- `EstadoVazio`: ícone (24px), título, uma frase de contexto e **uma ação** que resolve
  ("Montar meu Cronograma", "Limpar filtros").
- `EstadoErro`: o que falhou + "Tentar novamente". Não esconda o resto da página que carregou bem.
- Benchmark com menos de 30 concluintes: `EstadoVazio` com "O comparativo da turma aparece a partir de
  30 participantes."
