'use client';

import { Botao, Modal, ModalConfirmacao } from '@kofi/ui';
import { Upload } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import type { EstadoImportador } from './importador-csv';

type PropsModalImportacao = {
  /** Título do modal, como "Importar apostilas". */
  titulo: string;
  /** A tela de importação, que avisa o modal do que tem à mostra. */
  children: (aoMudarEstado: (estado: EstadoImportador) => void) => ReactNode;
};

/**
 * O botão "Importar" e o modal `lg` da importação do Admin (ADMIMP-02, ADMIMP-04, ADMIMP-18). Fechar só
 * fecha a tela: a importação confirmada segue no job. Com arquivo ou prévia sem confirmar, pergunta
 * "Descartar a importação?"; com a confirmação em voo, não fecha.
 */
export function ModalImportacao({ titulo, children }: PropsModalImportacao) {
  const [aberto, setAberto] = useState(false);
  const [estado, setEstado] = useState<EstadoImportador>('livre');
  const [descartando, setDescartando] = useState(false);

  const mudar = (abrir: boolean) => {
    if (abrir) setAberto(true);
    else if (estado === 'pendente') setDescartando(true);
    else if (estado === 'livre') setAberto(false);
  };

  return (
    <>
      <Botao variante="secundario" onClick={() => setAberto(true)}>
        <Upload aria-hidden strokeWidth={1.75} className="size-5" />
        Importar
      </Botao>
      <Modal aberto={aberto} aoMudar={mudar} titulo={titulo} tamanho="lg">
        {children(setEstado)}
      </Modal>
      <ModalConfirmacao
        aberto={descartando}
        aoMudar={setDescartando}
        titulo="Descartar a importação?"
        descricao="Os arquivos escolhidos e a prévia saem da tela, e nada é gravado."
        rotuloConfirmar="Descartar"
        aoConfirmar={async () => {
          setDescartando(false);
          setAberto(false);
        }}
      />
    </>
  );
}
