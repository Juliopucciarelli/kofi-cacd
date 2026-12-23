'use client';

import { AlertDialog } from 'radix-ui';
import { useState } from 'react';
import { Botao } from './botao.js';

type PropsConfirmacao = {
  aberto: boolean;
  aoMudar: (aberto: boolean) => void;
  titulo: string;
  descricao: string;
  rotuloConfirmar: string;
  /** A ação confirmada. O modal fica aberto, com o botão carregando, até ela terminar. */
  aoConfirmar: () => Promise<void>;
};

/** Confirmação antes de uma ação que não se desfaz com um clique (front-feedback.md §1). Esc e "Cancelar" fecham sem agir. */
export function ModalConfirmacao({ aberto, aoMudar, titulo, descricao, rotuloConfirmar, aoConfirmar }: PropsConfirmacao) {
  const [enviando, setEnviando] = useState(false);

  const confirmar = async () => {
    setEnviando(true);
    try {
      await aoConfirmar();
    } finally {
      setEnviando(false);
    }
  };

  return (
    <AlertDialog.Root open={aberto} onOpenChange={(abrir) => !enviando && aoMudar(abrir)}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-40 bg-fundo-sobreposicao" />
        <AlertDialog.Content className="fixed top-1/2 left-1/2 z-50 flex w-full max-w-modal -translate-x-1/2 -translate-y-1/2 flex-col gap-4 rounded-cartao border border-borda bg-fundo p-6 shadow-flutuante">
          <AlertDialog.Title asChild>
            <h2 className="text-cartao font-semibold text-texto">{titulo}</h2>
          </AlertDialog.Title>
          <AlertDialog.Description className="text-corpo text-texto-secundario">{descricao}</AlertDialog.Description>
          <div className="flex justify-end gap-2">
            <AlertDialog.Cancel asChild>
              <Botao variante="secundario" disabled={enviando}>
                Cancelar
              </Botao>
            </AlertDialog.Cancel>
            <Botao variante="primario" carregando={enviando} onClick={confirmar}>
              {rotuloConfirmar}
            </Botao>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
