'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { ConfirmacaoImportacaoRes, type ImportacaoReq } from '@kofi/contracts';
import { LIMITE_ARQUIVO_IMPORTACAO_BYTES } from '@kofi/core';
import { Aviso, Botao, CampoArquivo, CampoSelecao, chaveDoErro, Formulario, useFeedback } from '@kofi/ui';
import { useRouter } from 'next/navigation';
import { type ReactNode, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { apiCliente } from '../../../../cliente/api-cliente';

// O servidor confere tudo de novo; aqui só se evita mandar um arquivo que ele recusaria pelo tamanho (ARVORE-15, IMPQ-15).
const EscolhaArquivo = z.object({
  concursoId: z.uuid(),
  arquivo: z
    .custom<FileList>((valor) => typeof FileList !== 'undefined' && valor instanceof FileList && valor.length === 1, { message: 'Escolha o arquivo CSV.' })
    .refine((lista) => (lista.item(0)?.size ?? 0) <= LIMITE_ARQUIVO_IMPORTACAO_BYTES, { message: 'O arquivo passa de 25 MB.' }),
});
type EscolhaArquivo = z.infer<typeof EscolhaArquivo>;

type Recusado = { tipo: 'recusado'; motivo: string };

type PropsImportador<P extends { tipo: 'previa' }> = {
  concursos: { valor: string; rotulo: string }[];
  concursoId: string;
  /** Chamado quando a confirmação cria a importação. */
  aoIniciar?: () => void;
  /** Rótulo do campo do arquivo, como "CSV do Raio X". */
  rotuloArquivo: string;
  /** A página, que a troca do concurso recarrega com `?concurso=`. */
  rotaPagina: string;
  /** A rota da confirmação; a da prévia é ela com `/previa`. */
  urlApi: string;
  /** Nome da seção, como "Importação do Raio X". */
  rotulo: string;
  /** O texto do aviso depois da confirmação. */
  textoEmAndamento: string;
  esquemaPrevia: z.ZodType<P | Recusado>;
  painelPrevia: (previa: P) => ReactNode;
};

/** Escolha do concurso e do CSV, "Ver prévia", o resumo do que a importação faria e "Confirmar importação" (ARVORE-01, ARVORE-02, ARVORE-04, IMPQ-01, IMPQ-02, IMPQ-04). */
export function ImportadorCsv<P extends { tipo: 'previa' }>({
  concursos,
  concursoId,
  aoIniciar,
  rotuloArquivo,
  rotaPagina,
  urlApi,
  rotulo,
  textoEmAndamento,
  esquemaPrevia,
  painelPrevia,
}: PropsImportador<P>) {
  const router = useRouter();
  const feedback = useFeedback();
  const [resultado, setResultado] = useState<P | Recusado | ConfirmacaoImportacaoRes | null>(null);
  // O mesmo corpo da prévia vai na confirmação: o arquivo confirmado é o que o Admin viu.
  const [corpoDaPrevia, setCorpoDaPrevia] = useState<ImportacaoReq | null>(null);
  const [confirmando, setConfirmando] = useState(false);
  const form = useForm<EscolhaArquivo>({ resolver: zodResolver(EscolhaArquivo), mode: 'onTouched', defaultValues: { concursoId } });

  const trocarConcurso = (id: string) => {
    setResultado(null);
    router.replace(`${rotaPagina}?concurso=${encodeURIComponent(id)}`);
  };

  const verPrevia = async ({ concursoId: id, arquivo }: EscolhaArquivo) => {
    const escolhido = arquivo.item(0);
    if (!escolhido) return;
    // `File.text()` tira o BOM; o arquivo é guardado com o conteúdo exato (ARVORE-29), e a leitura do CSV ignora o BOM.
    const conteudo = new TextDecoder('utf-8', { ignoreBOM: true }).decode(await escolhido.arrayBuffer());
    const corpo: ImportacaoReq = { concursoId: id, arquivoNome: escolhido.name, conteudo };
    try {
      setResultado(await apiCliente(`${urlApi}/previa`, { metodo: 'POST', corpo, esquema: esquemaPrevia }));
      setCorpoDaPrevia(corpo);
    } catch (erro) {
      feedback.erro(chaveDoErro(erro));
    }
  };

  const confirmar = async () => {
    if (!corpoDaPrevia) return;
    setConfirmando(true);
    try {
      const confirmacao = await apiCliente(urlApi, { metodo: 'POST', corpo: corpoDaPrevia, esquema: ConfirmacaoImportacaoRes });
      setResultado(confirmacao);
      if (confirmacao.tipo === 'iniciada') aoIniciar?.();
      router.refresh();
    } catch (erro) {
      feedback.erro(chaveDoErro(erro));
    } finally {
      setConfirmando(false);
    }
  };

  const enviando = form.formState.isSubmitting;
  return (
    <section aria-label={rotulo} className="flex flex-col gap-6">
      <Formulario form={form} aoEnviar={verPrevia}>
        <CampoSelecao nome="concursoId" rotulo="Concurso" opcoes={concursos} aoMudar={trocarConcurso} />
        <CampoArquivo nome="arquivo" rotulo={rotuloArquivo} aceita=".csv,text/csv" />
        <div>
          <Botao variante="primario" type="submit" carregando={enviando}>
            {enviando ? 'Lendo o arquivo…' : 'Ver prévia'}
          </Botao>
        </div>
      </Formulario>
      {resultado?.tipo === 'recusado' && (
        <Aviso tipo="perigo" titulo="Arquivo recusado">
          {resultado.motivo}
        </Aviso>
      )}
      {resultado?.tipo === 'previa' && (
        <>
          {painelPrevia(resultado as P)}
          <div>
            <Botao variante="primario" onClick={confirmar} carregando={confirmando}>
              {confirmando ? 'Confirmando…' : 'Confirmar importação'}
            </Botao>
          </div>
        </>
      )}
      {resultado?.tipo === 'iniciada' && (
        <Aviso tipo="informacao" titulo="Importação em andamento">
          {textoEmAndamento}
        </Aviso>
      )}
    </section>
  );
}
