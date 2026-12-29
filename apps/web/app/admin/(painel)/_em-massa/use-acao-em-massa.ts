'use client';

import type { Recusado } from '@kofi/contracts';
import { chaveDoErro, useFeedback } from '@kofi/ui';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { z } from 'zod';
import { apiCliente } from '../../../../cliente/api-cliente';

/** O que a página mostra depois de uma ação: as contagens escritas e os recusados. */
export type Resumo = { frases: string[]; recusados: Recusado[] };

/** "N recusados." ou "N recusadas.", só quando houver (ARVORE-36, ARVORE-50, ARVORE-51). */
export function fraseDosRecusados(recusados: readonly Recusado[], palavra: 'recusados' | 'recusadas'): string[] {
  return recusados.length > 0 ? [`${recusados.length} ${palavra}.`] : [];
}

/**
 * Envia uma ação em massa e guarda o resumo para a página mostrar; depois limpa a seleção e recarrega a lista do
 * servidor. A falha da chamada vira o aviso de erro do catálogo.
 */
export function useAcaoEmMassa(aoConcluir: () => void) {
  const router = useRouter();
  const feedback = useFeedback();
  const [resumo, setResumo] = useState<Resumo | null>(null);

  async function enviar<R>(caminho: string, corpo: unknown, esquema: z.ZodType<R>, resumir: (resposta: R) => Resumo): Promise<void> {
    try {
      const resposta = await apiCliente(caminho, { metodo: 'POST', corpo, esquema });
      setResumo(resumir(resposta));
      aoConcluir();
      router.refresh();
    } catch (erro) {
      feedback.erro(chaveDoErro(erro));
    }
  }

  return { resumo, enviar };
}
