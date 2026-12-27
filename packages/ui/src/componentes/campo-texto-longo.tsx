'use client';

import { useFormContext } from 'react-hook-form';
import { CLASSES_CONTROLE, MolduraCampo } from '../primitivos/moldura-campo.js';
import { cn } from '../utilitarios/cn.js';

type PropsCampoTextoLongo = {
  nome: string;
  rotulo: string;
  /** Altura inicial, em linhas. */
  linhas?: number;
  /** Texto em fonte de largura fixa, para Markdown e código. */
  monoespacado?: boolean;
};

/** Texto de várias linhas; Enter quebra linha (front-formularios-e-buscas.md §1). */
export function CampoTextoLongo({ nome, rotulo, linhas = 12, monoespacado = false }: PropsCampoTextoLongo) {
  const { register, getValues } = useFormContext();
  // O valor inicial vai no próprio campo para sair preenchido no HTML do servidor.
  const inicial: unknown = getValues(nome);
  return (
    <MolduraCampo nome={nome} rotulo={rotulo}>
      {(atributos) => (
        <textarea {...atributos} rows={linhas} defaultValue={typeof inicial === 'string' ? inicial : undefined} className={cn(CLASSES_CONTROLE, 'py-2', monoespacado && 'font-mono text-meta')} {...register(nome)} />
      )}
    </MolduraCampo>
  );
}
