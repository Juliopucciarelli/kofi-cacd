'use client';

import { chaveDoErro, useFeedback } from '@kofi/ui';
import { sair } from './sessao';

/** O "Sair" das cascas: se o sign-out falha, o usuário fica na página e vê o erro do catálogo (CASCA-11). */
export function useSair(): () => Promise<void> {
  const feedback = useFeedback();
  return async () => {
    try {
      await sair();
    } catch (erro) {
      feedback.erro(chaveDoErro(erro));
    }
  };
}
