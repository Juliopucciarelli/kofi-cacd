'use client';

import { useFormContext } from 'react-hook-form';
import { MolduraCampo } from '../primitivos/moldura-campo.js';

type PropsCampoArquivo = {
  nome: string;
  rotulo: string;
  /** Tipos aceitos, como no atributo `accept` (ex.: ".csv,text/csv"). */
  aceita: string;
};

const MEGABYTE = 1024 * 1024;

function tamanhoLegivel(bytes: number): string {
  if (bytes < MEGABYTE) return `${Math.max(1, Math.round(bytes / 1024)).toLocaleString('pt-BR')} KB`;
  return `${(bytes / MEGABYTE).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} MB`;
}

/** Escolha de um arquivo: rótulo acima, nome e tamanho do escolhido abaixo, erro em `perigo`. O valor do formulário é a `FileList`. */
export function CampoArquivo({ nome, rotulo, aceita }: PropsCampoArquivo) {
  const { register, watch } = useFormContext();
  const lista: unknown = watch(nome);
  // No servidor não existe FileList: o campo sai vazio no HTML.
  const escolhido = typeof FileList !== 'undefined' && lista instanceof FileList ? lista.item(0) : null;
  return (
    <MolduraCampo
      nome={nome}
      rotulo={rotulo}
      apoio={
        escolhido && (
          <p className="text-meta text-texto-secundario">
            {escolhido.name} · {tamanhoLegivel(escolhido.size)}
          </p>
        )
      }
    >
      {(atributos) => (
        <input
          {...atributos}
          type="file"
          accept={aceita}
          className="min-h-11 rounded-controle border border-borda-campo bg-fundo px-3 py-2 text-corpo text-texto file:mr-3 file:rounded-controle file:border-0 file:bg-fundo-sutil file:px-3 file:py-1 file:text-corpo file:font-semibold file:text-texto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primaria aria-invalid:border-perigo"
          {...register(nome)}
        />
      )}
    </MolduraCampo>
  );
}
