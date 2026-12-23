# req-000b-casca-e-design-system verification

verified_sha: 8652f7792fe4d2d19fa4130ecec7f6d7d3543382
fix_pass_sha: 7c8a42ebc38e9c0e0d3128de2808cffe3f6e0222
**Verdict**: PASS
**Proofs**: `proofs.md` at 8652f77
**Verifier**: independent sub-agent (author != verifier)

## Findings

None - probes: script do tema extraído do `index.html` do `next build` (minificado, continua autocontido e válido); `sign-out.mjs` do Better Auth 1.7.31 lido (sem sessão responde 200 `{ success: true }`, o "Sair" não cai no 401 do `apiCliente`); CSS do sonner 2.0.8 lido (toast removido ganha um `::before` posicionado por cima do conteúdo, o segundo clique em "Desfazer" não chega ao botão); `new URL('/\\outro.site/api', origem)` (ver Notes).

## Notes

- N1, N2 e CASCA-22: os dois layouts chamam `acessoDaArea` com a área fixa (`'aluno'`/`'admin'`), então um caminho que o proxy não vê ou classifica errado (com ponto, codificado como `/%61dmin`) ainda passa pela regra de papel no layout. O papel vem só de `getSession`, com `cookieCache` desligado em `auth.ts`.
- CASCA-06/CASCA-50: no tema escuro o logo claro (o único com `alt="Kofi Concursos"`) fica com `display: none` e o escuro tem `alt=""`; o link do logo fica sem nome acessível no tema escuro. Não é Major pela régua do validate.md (acessibilidade, não dinheiro, dado ou recusa), mas vale corrigir: pôr o `alt` no escuro também, ou o `aria-label="Kofi Concursos"` no `Link` e `alt=""` nas duas imagens. (Fix pass: `aria-label` no `Link` em 7c8a42e; a imagem clara mantém o `alt` que CASCA-06 pede.)
- CASCA-40: a guarda de `apiCliente` recusa `https://…` e `//…`, mas aceita `/\outro.site/api`, que o parser de URL resolve para `http://outro.site/api` (confirmado com `new URL`). Como `credentials: 'same-origin'`, o cookie não vai junto, e os caminhos vêm do código, não do usuário; por isso fica como nota. Fix sugerido: resolver `new URL(caminho, location.origin)` e recusar quando `origin` difere.
- CASCA-37: uma resposta 2xx de corpo vazio (por exemplo 204) vira `erro_inesperado`, a menos que o esquema aceite `undefined`. Fiel ao texto do critério; a primeira feature com 204 vai precisar decidir isso.
- CASCA-39: o `apiCliente` navega para `/?motivo=nao_autenticado` em qualquer 401. Se as telas de login (`req-015`, `req-001`) usarem o `apiCliente` para enviar a senha, um 401 de senha errada vai tirar o usuário da tela de login. Fica para essas features.
- CASCA-24/CASCA-26: como `id = chave`, um `feedback.sucesso(k)` com a mesma chave de um erro visível troca o toast de erro (que não fecha sozinho) por um que fecha em 4 s. Nenhuma chave hoje serve aos dois canais.
- CASCA-27: o teste só clica uma vez. No jsdom, um segundo clique antes de o sonner desmontar o toast chamaria `aoDesfazer` de novo. No navegador, o `::before` do toast removido cobre o botão, então o comportamento está certo; a garantia vem do CSS do sonner, não do código do Kofi.
- Processo: li o `tasks.md` inteiro de uma vez, então o `## Handoff` passou pela minha leitura. Não usei o que ele diz como critério de aceite; os julgamentos acima vêm do spec, do diff e das sondas.
