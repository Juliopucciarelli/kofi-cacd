'use client';

import type { ReactNode } from 'react';
import { type FieldValues, FormProvider, type SubmitHandler, type UseFormReturn } from 'react-hook-form';

type PropsFormulario<T extends FieldValues> = {
  form: UseFormReturn<T>;
  aoEnviar: SubmitHandler<T>;
  children: ReactNode;
  className?: string;
};

/**
 * Formulário do Kofi: valida pelo schema do contrato antes de enviar e leva o foco ao primeiro
 * campo inválido (front-formularios-e-buscas.md §1). A validação do navegador fica desligada.
 */
export function Formulario<T extends FieldValues>({ form, aoEnviar, children, className }: PropsFormulario<T>) {
  return (
    <FormProvider {...form}>
      <form noValidate onSubmit={form.handleSubmit(aoEnviar)} className={className ?? 'flex flex-col gap-4'}>
        {children}
      </form>
    </FormProvider>
  );
}
