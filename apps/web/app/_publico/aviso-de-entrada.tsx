'use client';

import { chaveDoAvisoDeEntrada } from '@kofi/core';
import { Aviso, AVISOS_DE_ENTRADA } from '@kofi/ui';
import { useSearchParams } from 'next/navigation';

/** Por que o login Google voltou para `/` (?error=…, AUTH-06 a AUTH-09). O valor recebido nunca aparece. */
export function AvisoDeEntrada() {
  const chave = chaveDoAvisoDeEntrada({ error: useSearchParams()?.get('error') });
  if (!chave) return null;
  return (
    <Aviso tipo="aviso" titulo={AVISOS_DE_ENTRADA[chave].texto}>
      {null}
    </Aviso>
  );
}
