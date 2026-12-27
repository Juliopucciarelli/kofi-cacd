'use client';

import { useId } from 'react';
import { useFormContext } from 'react-hook-form';
import { ErroDoCampo, useErroDoCampo } from '../primitivos/moldura-campo.js';

type PropsCampoRadio = {
  nome: string;
  rotulo: string;
  opcoes: { valor: string; rotulo: string }[];
};

/** De 2 a 4 opções exclusivas, todas à vista (front-formularios-e-buscas.md §1). */
export function CampoRadio({ nome, rotulo, opcoes }: PropsCampoRadio) {
  const { register, getValues } = useFormContext();
  // A opção inicial vai marcada no próprio HTML do servidor.
  const inicial: unknown = getValues(nome);
  const erro = useErroDoCampo(nome);
  const id = useId();
  const idErro = `${id}-erro`;
  return (
    <fieldset aria-invalid={erro ? true : undefined} aria-describedby={erro ? idErro : undefined} className="flex flex-col gap-2">
      <legend className="mb-2 text-corpo font-semibold text-texto">{rotulo}</legend>
      <div className="flex flex-wrap gap-x-6 gap-y-2">
        {opcoes.map((opcao) => (
          <label key={opcao.valor} className="flex min-h-11 items-center gap-2 text-corpo text-texto">
            <input type="radio" value={opcao.valor} defaultChecked={inicial === opcao.valor} className="size-4 accent-primaria" {...register(nome)} />
            {opcao.rotulo}
          </label>
        ))}
      </div>
      <ErroDoCampo id={idErro} erro={erro} />
    </fieldset>
  );
}
