'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { type ImportacaoArvoreReq, PreviaImportacaoArvoreRes } from '@kofi/contracts';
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
};

/** Escolha do concurso e do CSV, "Ver prévia" e o resumo do que a importação faria (ARVORE-01, ARVORE-02, ARVORE-15, ARVORE-19). */
export function ImportadorArvore({ concursos, concursoId }: PropsImportador) {
  const router = useRouter();
  const feedback = useFeedback();
  const [resultado, setResultado] = useState<PreviaImportacaoArvoreRes | null>(null);
  const form = useForm<EscolhaArquivo>({ resolver: zodResolver(EscolhaArquivo), mode: 'onTouched', defaultValues: { concursoId } });

  const trocarConcurso = (id: string) => {
    setResultado(null);
    router.replace(`/admin/assuntos?concurso=${encodeURIComponent(id)}`);
  };

  const verPrevia = async ({ concursoId: id, arquivo }: EscolhaArquivo) => {
    const escolhido = arquivo.item(0);
    if (!escolhido) return;
    const corpo: ImportacaoArvoreReq = { concursoId: id, arquivoNome: escolhido.name, conteudo: await escolhido.text() };
    try {
      setResultado(await apiCliente('/api/v1/admin/assuntos/importacoes/previa', { metodo: 'POST', corpo, esquema: PreviaImportacaoArvoreRes }));
    } catch (erro) {
      feedback.erro(chaveDoErro(erro));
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
      {resultado?.tipo === 'previa' && <PainelPrevia previa={resultado} />}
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
