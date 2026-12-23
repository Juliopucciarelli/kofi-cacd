'use client';

import { CircleExclamationPoint } from 'lucide-react';
import { useId } from 'react';
import { useFormContext } from 'react-hook-form';

type PropsCampoTexto = {
  nome: string;
  rotulo: string;
  tipo?: 'text' | 'email' | 'password';
  autoComplete?: string;
};

/** Campo de uma linha: rótulo acima, erro abaixo em `perigo`, com ícone (front-formularios-e-buscas.md §1). */
export function CampoTexto({ nome, rotulo, tipo = 'text', autoComplete }: PropsCampoTexto) {
  const { register, formState } = useFormContext();
  const id = useId();
  const erro = formState.errors[nome]?.message;
  const idErro = `${id}-erro`;
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-corpo font-semibold text-texto">
        {rotulo}
      </label>
      <input
        id={id}
        type={tipo}
        autoComplete={autoComplete}
        aria-invalid={erro ? true : undefined}
        aria-describedby={erro ? idErro : undefined}
        className="min-h-11 rounded-controle border border-borda-campo bg-fundo px-3 text-corpo text-texto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primaria aria-invalid:border-perigo"
        {...register(nome)}
      />
      {typeof erro === 'string' && (
        <p id={idErro} className="flex items-center gap-2 text-meta text-perigo">
          <CircleExclamationPoint aria-hidden strokeWidth={1.75} className="size-4 shrink-0" />
          {erro}
        </p>
      )}
    </div>
  );
}
