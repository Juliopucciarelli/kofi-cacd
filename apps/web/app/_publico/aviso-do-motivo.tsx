'use client';

import { Aviso, ehChaveMensagem, type Mensagem, MENSAGENS } from '@kofi/ui';
import { useSearchParams } from 'next/navigation';

/** Mostra por que o usuário voltou para `/` (?motivo=…). Só chave do catálogo; o valor recebido nunca aparece. */
export function AvisoDoMotivo() {
  const motivo = useSearchParams()?.get('motivo');
  if (!motivo || !ehChaveMensagem(motivo)) return null;
  const { titulo, texto }: Mensagem = MENSAGENS[motivo];
  return (
    <Aviso tipo="informacao" titulo={titulo ?? texto}>
      {titulo ? texto : null}
    </Aviso>
  );
}
