import Link from 'next/link';
import { RodapeJuridico } from '../../_publico/rodape-juridico';

/** Um bloco do documento jurídico, na ordem do `.docx` v1.1 (AUTH-19). A primeira linha da tabela é o cabeçalho. */
export type BlocoJuridico =
  | { tipo: 'titulo' | 'subtitulo' | 'secao' | 'paragrafo'; texto: string }
  | { tipo: 'tabela'; linhas: readonly (readonly string[])[] };

function Bloco({ bloco }: { bloco: BlocoJuridico }) {
  switch (bloco.tipo) {
    case 'titulo':
      return <h1 className="text-secao font-semibold text-texto">{bloco.texto}</h1>;
    case 'subtitulo':
      return <p className="text-meta text-texto-secundario">{bloco.texto}</p>;
    case 'secao':
      return <h2 className="mt-4 text-cartao font-semibold text-texto">{bloco.texto}</h2>;
    case 'paragrafo':
      return <p className="text-leitura text-texto">{bloco.texto}</p>;
    case 'tabela': {
      const [cabecalho = [], ...linhas] = bloco.linhas;
      return (
        // Colunas de largura fixa e quebra de palavra: a tabela cabe em 360px sem rolagem lateral (AUTH-23).
        <table className="w-full table-fixed border-collapse text-meta text-texto break-words">
          <thead>
            <tr>
              {cabecalho.map((celula) => (
                <th key={celula} scope="col" className="border border-borda bg-fundo-sutil p-2 text-left font-semibold">
                  {celula}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {linhas.map((linha) => (
              <tr key={linha[0]}>
                {linha.map((celula) => (
                  <td key={celula} className="border border-borda p-2 align-top">
                    {celula}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      );
    }
  }
}

/** Página de um documento jurídico público: link para a entrada, o texto do `.docx` e o rodapé de AUTH-01 (AUTH-19, AUTH-20). */
export function DocumentoJuridico({ blocos }: { blocos: readonly BlocoJuridico[] }) {
  return (
    <main id="conteudo" className="flex min-h-dvh flex-col items-center gap-8 bg-fundo-sutil p-6 max-md:p-4">
      <div className="flex w-full max-w-3xl flex-col gap-4 rounded-cartao border border-borda bg-fundo p-8 max-md:p-4">
        <Link href="/" className="inline-flex min-h-11 items-center self-start text-meta font-semibold text-primaria underline">
          Voltar para a página inicial
        </Link>
        <article className="flex flex-col gap-3">
          {blocos.map((bloco) => (
            <Bloco key={bloco.tipo === 'tabela' ? 'tabela' : bloco.texto} bloco={bloco} />
          ))}
        </article>
      </div>
      <RodapeJuridico />
    </main>
  );
}
