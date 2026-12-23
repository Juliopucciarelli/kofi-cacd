'use client';

import { Botao, chaveDoErro, useFeedback } from '@kofi/ui';
import { useState } from 'react';
import { entrarComGoogle } from '../../cliente/sessao';

/** "Entrar Grátis com Google" (REQ-001): leva à autorização do Google (AUTH-02). */
export function BotaoGoogle() {
  const feedback = useFeedback();
  const [enviando, setEnviando] = useState(false);

  async function entrar() {
    setEnviando(true);
    try {
      await entrarComGoogle();
    } catch (erro) {
      feedback.erro(chaveDoErro(erro));
      setEnviando(false);
    }
  }

  return (
    <Botao variante="primario" type="button" carregando={enviando} onClick={entrar}>
      Entrar Grátis com Google
    </Botao>
  );
}
