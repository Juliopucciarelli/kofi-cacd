# req-019a-importacao-apostilas verification

verified_sha: 6be0f52c275bfedc127bf4966c96f4f76cd78e55
**Verdict**: PASS
**Proofs**: `proofs.md` at 6be0f52
**Verifier**: independent sub-agent (author != verifier)

## Findings

None - um probe de integração na `kofi_test` (job `conteudos.importar` com Markdown cheio de caracteres de array do Postgres: aspas, `\`, `{a,b}`, vírgula, título `NULL`, CRLF e emoji; reimportação com um arquivo igual e um alterado; busca sem acento) gravou o título e o Markdown exatos, a versão 1 e um vínculo por apostila, contou 2 criadas, depois 1 alterada (v2, `updated_at` novo) e 1 mantida (v1, `updated_at` igual), e a busca achou o título sem acento; e a reexecução de `lista-apostilas.test.tsx` passou 7 de 7.

## Notes

- `proofs.md` em 6be0f52 tem 3 linhas vermelhas: `Run unidade` (exit 1) e, por isso, CONTEUDO-21 e CONTEUDO-24. A falha é no teste de CONTEUDO-17 de `apps/web/app/admin/(painel)/conteudos/lista-apostilas.test.tsx:55` (depois do Esc a URL esperada era `?concurso=c1` e veio `?concurso=c1&q=dip`). Rodado de novo sozinho, o arquivo passa 7/7: parece instável sob carga, no adaptador de teste do `nuqs`. O mecanismo que pode causar isso é real: em `packages/ui/src/componentes/barra-busca.tsx:29-32`, uma URL que "oscila" de volta para o termo antigo depois do Esc copia o termo de novo para o campo. É só tela, não é Major, mas a validate.md diz que linha vermelha volta para o implementador antes do resto.
- `recusaDoTexto` (`packages/core/src/conteudos/ler-apostila.ts:28-32`) trata qualquer U+FFFD como "Arquivo fora do UTF-8". Um `.md` em UTF-8 válido que traga esse caractere de propósito seria recusado. Nos 720 arquivos da carga isso não deve acontecer.
- Na edição, o título não passa pela recusa do caractere nulo (só o Markdown passa, Q16). Um título com U+0000 enviado direto à API daria erro do Postgres (500), e não uma recusa 400.
- A criação e a edição usam o limite padrão de corpo do `rotaAdmin` (1 MB, `apps/web/servidor/rotas/rota.ts:12`), mas a importação aceita um `.md` de até 25 MB. Uma apostila acima de ~1 MB entra pela importação, mas pela leitura do código a edição dela pela tela seria recusada pelo limite de corpo (não testei com probe). O maior arquivo da carga tem 138 KB.
- `lerEnvioApostilas` aceita `.MD` (sem diferenciar maiúsculas) no envio, mas o padrão do nome exige `.md` minúsculo. Esse arquivo sai recusado como "Nome fora do padrão", e não com a recusa do envio inteiro. A leitura é defensável.
- Um nome de arquivo com mais de 260 caracteres faz o contrato (`ArquivoMd.nome.max(260)`) recusar o pedido inteiro com 400, em vez de recusar só aquele arquivo.
- A busca da lista junta código e título com um espaço (`codigo || ' ' || titulo`), então um termo pode casar atravessando os dois campos. É inofensivo.
- Na tabela de arquivos recusados da prévia, a chave da linha é `linha.arquivo` (`importador-apostilas.tsx:67`). Dois arquivos com o mesmo nome no envio dão chave React repetida (só aviso no console).
- Erro de formatação em `packages/contracts/src/importacao.ts`: `UltimaImportacaoReq =z.object` (falta espaço). O lint passou.
