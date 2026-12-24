'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { ConfirmacaoImportacaoArvoreRes, type ImportacaoArvoreReq, PreviaImportacaoArvoreRes } from '@kofi/contracts';
import { LIMITE_ARQUIVO_IMPORTACAO_BYTES } from '@kofi/core';
import { Aviso, Botao, CampoArquivo, CampoSelecao, chaveDoErro, Formulario, TabelaDados, useFeedback } from '@kofi/ui';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { apiCliente } from '../../../../cliente/api-cliente';

// O servidor confere tudo de novo; aqui só se evita mandar um arquivo que ele recusaria pelo tamanho (ARVORE-15).
const EscolhaArquivo = z.object({
  concursoId: z.uuid(),
  arquivo: z
    .custom<FileList>((valor) => typeof FileList !== 'undefined' && valor instanceof FileList && valor.length === 1, { message: 'Escolha o arquivo CSV.' })
    .refine((lista) => (lista.item(0)?.size ?? 0) <= LIMITE_ARQUIVO_IMPORTACAO_BYTES, { message: 'O arquivo passa de 25 MB.' }),
});
type EscolhaArquivo = z.infer<typeof EscolhaArquivo>;

type Previa = Extract<PreviaImportacaoArvoreRes, { tipo: 'previa' }>;
type Recusada = Previa['recusadas'][number];

const COLUNAS_RECUSADAS = [
  { id: 'linha', titulo: 'Linha', celula: (linha: Recusada) => linha.linha },
  { id: 'coluna', titulo: 'Coluna', celula: (linha: Recusada) => linha.coluna },
  { id: 'motivo', titulo: 'Motivo', celula: (linha: Recusada) => linha.motivo },
];

type PropsImportador = {
  concursos: { valor: string; rotulo: string }[];
  concursoId: string;
  /** Chamado quando a confirmação cria a importação. */
  aoIniciar?: () => void;
};

/** Escolha do concurso e do CSV, "Ver prévia", o resumo do que a importação faria e "Confirmar importação" (ARVORE-01, ARVORE-02, ARVORE-04, ARVORE-15, ARVORE-19). */
export function ImportadorArvore({ concursos, concursoId, aoIniciar }: PropsImportador) {
  const router = useRouter();
  const feedback = useFeedback();
  const [resultado, setResultado] = useState<PreviaImportacaoArvoreRes | ConfirmacaoImportacaoArvoreRes | null>(null);
  // O mesmo corpo da prévia vai na confirmação: o arquivo confirmado é o que o Admin viu.
  const [corpoDaPrevia, setCorpoDaPrevia] = useState<ImportacaoArvoreReq | null>(null);
  const [confirmando, setConfirmando] = useState(false);
  const form = useForm<EscolhaArquivo>({ resolver: zodResolver(EscolhaArquivo), mode: 'onTouched', defaultValues: { concursoId } });

  const trocarConcurso = (id: string) => {
    setResultado(null);
    router.replace(`/admin/assuntos?concurso=${encodeURIComponent(id)}`);
  };

  const verPrevia = async ({ concursoId: id, arquivo }: EscolhaArquivo) => {
    const escolhido = arquivo.item(0);
    if (!escolhido) return;
    // `File.text()` tira o BOM; o arquivo é guardado com o conteúdo exato (ARVORE-29), e a leitura do CSV ignora o BOM.
    const conteudo = new TextDecoder('utf-8', { ignoreBOM: true }).decode(await escolhido.arrayBuffer());
    const corpo: ImportacaoArvoreReq = { concursoId: id, arquivoNome: escolhido.name, conteudo };
    try {
      setResultado(await apiCliente('/api/v1/admin/assuntos/importacoes/previa', { metodo: 'POST', corpo, esquema: PreviaImportacaoArvoreRes }));
      setCorpoDaPrevia(corpo);
    } catch (erro) {
      feedback.erro(chaveDoErro(erro));
    }
  };

  const confirmar = async () => {
    if (!corpoDaPrevia) return;
    setConfirmando(true);
    try {
      const confirmacao = await apiCliente('/api/v1/admin/assuntos/importacoes', { metodo: 'POST', corpo: corpoDaPrevia, esquema: ConfirmacaoImportacaoArvoreRes });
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
    <section aria-label="Importação da árvore" className="flex flex-col gap-6">
      <Formulario form={form} aoEnviar={verPrevia}>
        <CampoSelecao nome="concursoId" rotulo="Concurso" opcoes={concursos} aoMudar={trocarConcurso} />
        <CampoArquivo nome="arquivo" rotulo="Arquivo CSV da árvore" aceita=".csv,text/csv" />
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
          <PainelPrevia previa={resultado} />
          <div>
            <Botao variante="primario" onClick={confirmar} carregando={confirmando}>
              {confirmando ? 'Confirmando…' : 'Confirmar importação'}
            </Botao>
          </div>
        </>
      )}
      {resultado?.tipo === 'iniciada' && (
        <Aviso tipo="informacao" titulo="Importação em andamento">
          Os assuntos estão sendo gravados. As linhas recusadas na prévia ficam de fora.
        </Aviso>
      )}
    </section>
  );
}

function PainelPrevia({ previa }: { previa: Previa }) {
  const contagens: [string, number][] = [
    ['Novos', previa.novos],
    ['Alterados', previa.alterados],
    ['Iguais', previa.iguais],
    ['Pais deduzidos pelo código', previa.paisDeduzidos],
    ['Linhas recusadas', previa.recusadas.length],
  ];
  return (
    <div className="flex flex-col gap-6" aria-label="Prévia da importação" role="region">
      <h2 className="text-secao font-semibold text-texto">Prévia da importação</h2>
      <dl className="grid grid-cols-2 gap-4 sm:grid-cols-5">
        {contagens.map(([rotulo, total]) => (
          <div key={rotulo} className="flex flex-col gap-1">
            <dt className="text-meta text-texto-secundario">{rotulo}</dt>
            <dd className="text-cartao font-semibold text-texto">{total}</dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-col gap-2">
        <h3 className="text-cartao font-semibold text-texto">Subtópicos por faixa de incidência</h3>
        <ul className="flex flex-wrap gap-4 text-corpo text-texto">
          {previa.porFaixa.map((faixa) => (
            <li key={faixa.faixa}>
              {faixa.rotulo}: <span className="font-semibold">{faixa.total}</span>
            </li>
          ))}
        </ul>
      </div>
      {previa.ausentes.length > 0 && (
        <Aviso tipo="informacao" titulo="Assuntos que não estão no arquivo">
          Continuam no banco como estão: {previa.ausentes.join(', ')}.
        </Aviso>
      )}
      {previa.recusadas.length > 0 && (
        <TabelaDados rotulo="Linhas recusadas" colunas={COLUNAS_RECUSADAS} linhas={previa.recusadas} chaveDaLinha={(linha) => `${linha.linha}-${linha.coluna}`} />
      )}
    </div>
  );
}
