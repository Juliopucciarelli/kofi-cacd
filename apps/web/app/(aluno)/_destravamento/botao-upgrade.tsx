'use client';

import { Botao } from '@kofi/ui';
import { ModalDestravamento, useModalDestravamento } from './modal-destravamento';

/** "Upgrade" no canto direito do cabeçalho; abre o modal com o ponto `cabecalho_upgrade` (CHECKOUT-07, CHECKOUT-09, CHECKOUT-18). */
export function BotaoUpgrade() {
  const { abrir, ...modal } = useModalDestravamento('cabecalho_upgrade');
  return (
    <>
      <Botao variante="primario" onClick={abrir}>
        Upgrade
      </Botao>
      <ModalDestravamento {...modal} />
    </>
  );
}
