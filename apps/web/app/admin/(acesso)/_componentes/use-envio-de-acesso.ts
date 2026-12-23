'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { type DefaultValues, type FieldValues, useForm } from 'react-hook-form';
import type { z } from 'zod';

/**
 * Formulário das telas de acesso: valida pelo contrato, roda o envio e navega para o destino que ele
 * devolve. Uma falha fica em `erro`, para a tela mostrar o texto do catálogo.
 */
export function useEnvioDeAcesso<T extends FieldValues>(
  esquema: z.ZodType<T, T>,
  valoresIniciais: DefaultValues<T>,
  executar: (entrada: T) => Promise<string>,
) {
  const router = useRouter();
  const [erro, setErro] = useState<unknown>(null);
  const form = useForm<T>({ resolver: zodResolver(esquema), mode: 'onTouched', defaultValues: valoresIniciais });

  const enviar = async (entrada: T) => {
    setErro(null);
    try {
      router.replace(await executar(entrada));
    } catch (falha) {
      setErro(falha);
    }
  };

  return { form, erro, enviar, enviando: form.formState.isSubmitting };
}
