'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { ConfirmacaoImportacaoRes, type ImportacaoReq } from '@kofi/contracts';
import { LIMITE_ARQUIVO_IMPORTACAO_BYTES } from '@kofi/core';
import { Aviso, Botao, CampoArquivo, CampoSelecao, chaveDoErro, Formulario, useFeedback } from '@kofi/ui';
import { useRouter } from 'next/navigation';
import { type ReactNode, useEffect, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { apiCliente } from '../../../../cliente/api-cliente';

type MensagensEscolha = { semArquivo: string; grande: string };

const MENSAGENS_CSV: MensagensEscolha = { semArquivo: 'Escolha o arquivo CSV.', grande: 'O arquivo passa de 25 MB.' };

// O servidor confere tudo de novo; aqui só se evita mandar o que ele recusaria pelo tamanho (ARVORE-15, IMPQ-15, CONTEUDO-07).
function esquemaEscolha(multiplos: boolean, mensagens: MensagensEscolha) {
  return z.object({
    concursoId: z.uuid(),
    arquivo: z
      .custom<FileList>((valor) => typeof FileList !== 'undefined' && valor instanceof FileList && (multiplos ? valor.length > 0 : valor.length === 1), {
        message: mensagens.semArquivo,
      })
      .refine((lista) => Array.from(lista).reduce((soma, arquivo) => soma + arquivo.size, 0) <= LIMITE_ARQUIVO_IMPORTACAO_BYTES, { message: mensagens.grande }),
  });
}
type EscolhaArquivo = z.infer<ReturnType<typeof esquemaEscolha>>;

type Recusado = { tipo: 'recusado'; motivo: string };

/** O que o importador tem à mostra, para o modal decidir se fecha (ADMIMP-18): nada a perder, arquivo ou prévia sem confirmar, ou a confirmação em voo. */
export type EstadoImportador = 'livre' | 'pendente' | 'confirmando';

/** O texto exato do arquivo: `File.text()` tiraria o BOM, e o arquivo é guardado como veio (ARVORE-29). */
export async function textoDoArquivo(arquivo: File): Promise<string> {
  return new TextDecoder('utf-8', { ignoreBOM: true }).decode(await arquivo.arrayBuffer());
}

/** O corpo do CSV: o concurso, o nome e o texto do arquivo único. */
async function corpoDoCsv(arquivos: File[], concursoId: string): Promise<ImportacaoReq | null> {
  const [escolhido] = arquivos;
  if (!escolhido) return null;
  return { concursoId, arquivoNome: escolhido.name, conteudo: await textoDoArquivo(escolhido) };
}

type PropsImportador<P extends { tipo: 'previa' }> = {
  concursos: { valor: string; rotulo: string }[];
  concursoId: string;
  /** Chamado quando a confirmação cria a importação. */
  aoIniciar?: () => void;
  /** Avisa o modal do que está à mostra; ao desmontar, volta a `livre`. */
  aoMudarEstado?: (estado: EstadoImportador) => void;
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
  /** Tipos aceitos pelo campo; o padrão é o CSV. */
  aceita?: string;
  /** Vários arquivos de uma vez, como os .md das apostilas. */
  multiplos?: boolean;
  /** As mensagens do campo sem arquivo e acima de 25 MB; o padrão fala do CSV. */
  mensagens?: MensagensEscolha;
  /** O corpo da prévia e da confirmação a partir dos arquivos escolhidos; o padrão manda o CSV como texto. */
  montarCorpo?: (arquivos: File[], concursoId: string) => Promise<unknown>;
};

/** Escolha do concurso e do CSV, "Ver prévia", o resumo do que a importação faria e "Confirmar importação" (ARVORE-01, ARVORE-02, ARVORE-04, IMPQ-01, IMPQ-02, IMPQ-04). */
export function ImportadorCsv<P extends { tipo: 'previa' }>({
  concursos,
  concursoId,
  aoIniciar,
  aoMudarEstado,
  rotuloArquivo,
  rotaPagina,
  urlApi,
  rotulo,
  textoEmAndamento,
  esquemaPrevia,
  painelPrevia,
  aceita = '.csv,text/csv',
  multiplos = false,
  mensagens = MENSAGENS_CSV,
  montarCorpo = corpoDoCsv,
}: PropsImportador<P>) {
  const router = useRouter();
  const feedback = useFeedback();
  const [resultado, setResultado] = useState<P | Recusado | ConfirmacaoImportacaoRes | null>(null);
  // O mesmo corpo da prévia vai na confirmação: o arquivo confirmado é o que o Admin viu.
  const [corpoDaPrevia, setCorpoDaPrevia] = useState<unknown>(null);
  const [confirmando, setConfirmando] = useState(false);
  const [esquema] = useState(() => esquemaEscolha(multiplos, mensagens));
  const form = useForm<EscolhaArquivo>({ resolver: zodResolver(esquema), mode: 'onTouched', defaultValues: { concursoId } });
  const arquivos = useWatch({ control: form.control, name: 'arquivo' });

  const temArquivo = typeof FileList !== 'undefined' && arquivos instanceof FileList && arquivos.length > 0;
  const estado: EstadoImportador = confirmando
    ? 'confirmando'
    : resultado?.tipo !== 'iniciada' && (resultado?.tipo === 'previa' || temArquivo)
      ? 'pendente'
      : 'livre';
  useEffect(() => {
    aoMudarEstado?.(estado);
    return () => aoMudarEstado?.('livre');
  }, [estado, aoMudarEstado]);

  const trocarConcurso = (id: string) => {
    setResultado(null);
    router.replace(`${rotaPagina}?concurso=${encodeURIComponent(id)}`);
  };

  const verPrevia = async ({ concursoId: id, arquivo }: EscolhaArquivo) => {
    const corpo = await montarCorpo(Array.from(arquivo), id);
    if (corpo === null) return;
    try {
      setResultado(await apiCliente(`${urlApi}/previa`, { metodo: 'POST', corpo, esquema: esquemaPrevia }));
      setCorpoDaPrevia(corpo);
    } catch (erro) {
      feedback.erro(chaveDoErro(erro));
    }
  };

  const confirmar = async () => {
    if (corpoDaPrevia === null) return;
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
        <CampoArquivo nome="arquivo" rotulo={rotuloArquivo} aceita={aceita} multiplos={multiplos} />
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
