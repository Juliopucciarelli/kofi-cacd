'use client';

import { useFormContext } from 'react-hook-form';
import { CLASSES_CONTROLE, MolduraCampo } from '../primitivos/moldura-campo.js';

type PropsCampoTexto = {
  nome: string;
  rotulo: string;
  /** `number` guarda o valor como número no formulário. */
  tipo?: 'text' | 'email' | 'password' | 'number';
  autoComplete?: string;
};

/** Campo de uma linha: rótulo acima, erro abaixo em `perigo`, com ícone (front-formularios-e-buscas.md §1). */
export function CampoTexto({ nome, rotulo, tipo = 'text', autoComplete }: PropsCampoTexto) {
  const { register, getValues } = useFormContext();
  const numero = tipo === 'number';
  // O valor inicial vai no próprio campo para sair preenchido no HTML do servidor.
  const inicial: unknown = getValues(nome);
  return (
    <MolduraCampo nome={nome} rotulo={rotulo}>
      {(atributos) => (
        <input
          {...atributos}
          type={tipo}
          defaultValue={typeof inicial === 'string' || (typeof inicial === 'number' && Number.isFinite(inicial)) ? inicial : undefined}
          inputMode={numero ? 'numeric' : undefined}
          autoComplete={autoComplete}
          className={CLASSES_CONTROLE}
          {...register(nome, numero ? { valueAsNumber: true } : undefined)}
        />
      )}
    </MolduraCampo>
  );
}
