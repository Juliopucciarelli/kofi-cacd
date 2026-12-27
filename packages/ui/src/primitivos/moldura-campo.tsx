'use client';

import { CircleExclamationPoint } from 'lucide-react';
import { type ReactNode, useId } from 'react';
import { useFormContext } from 'react-hook-form';

/** Classes do controle de um campo: altura de toque, borda do campo e borda de perigo quando inválido. */
export const CLASSES_CONTROLE =
  'min-h-11 rounded-controle border border-borda-campo bg-fundo px-3 text-corpo text-texto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primaria aria-invalid:border-perigo';

type AtributosControle = { id: string; 'aria-invalid': true | undefined; 'aria-describedby': string | undefined };

type PropsMolduraCampo = {
  nome: string;
  rotulo: string;
  /** Desenha o controle com os atributos de acessibilidade que ligam rótulo e erro. */
  children: (atributos: AtributosControle) => ReactNode;
  /** Texto abaixo do controle, antes do erro. */
  apoio?: ReactNode;
};

/** O erro do campo no formulário, ou undefined. */
export function useErroDoCampo(nome: string): string | undefined {
  const { formState } = useFormContext();
  const erro = formState.errors[nome]?.message;
  return typeof erro === 'string' ? erro : undefined;
}

/** A linha do erro abaixo do campo, em `perigo`, com ícone. */
export function ErroDoCampo({ id, erro }: { id: string; erro: string | undefined }) {
  if (erro === undefined) return null;
  return (
    <p id={id} className="flex items-center gap-2 text-meta text-perigo">
      <CircleExclamationPoint aria-hidden strokeWidth={1.75} className="size-4 shrink-0" />
      {erro}
    </p>
  );
}

/** Rótulo acima, controle, erro abaixo em `perigo` com ícone: o que todo campo do formulário tem (front-formularios-e-buscas.md §1). */
export function MolduraCampo({ nome, rotulo, children, apoio }: PropsMolduraCampo) {
  const erro = useErroDoCampo(nome);
  const id = useId();
  const idErro = `${id}-erro`;
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-corpo font-semibold text-texto">
        {rotulo}
      </label>
      {children({ id, 'aria-invalid': erro ? true : undefined, 'aria-describedby': erro ? idErro : undefined })}
      {apoio}
      <ErroDoCampo id={idErro} erro={erro} />
    </div>
  );
}
