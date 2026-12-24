'use client';

import { useFormContext } from 'react-hook-form';
import { CLASSES_CONTROLE, MolduraCampo } from '../primitivos/moldura-campo.js';

type PropsCampoTexto = {
  nome: string;
  rotulo: string;
  tipo?: 'text' | 'email' | 'password';
  autoComplete?: string;
};

/** Campo de uma linha: rótulo acima, erro abaixo em `perigo`, com ícone (front-formularios-e-buscas.md §1). */
export function CampoTexto({ nome, rotulo, tipo = 'text', autoComplete }: PropsCampoTexto) {
  const { register } = useFormContext();
  return (
    <MolduraCampo nome={nome} rotulo={rotulo}>
      {(atributos) => <input {...atributos} type={tipo} autoComplete={autoComplete} className={CLASSES_CONTROLE} {...register(nome)} />}
    </MolduraCampo>
  );
}
