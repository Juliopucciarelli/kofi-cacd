import { screen } from '@testing-library/react';
import { expect, type Mock } from 'vitest';

/** O campo foi marcado com a mensagem do contrato e nada foi ao servidor. */
export async function esperarCampoRecusado(rotulo: string, mensagem: string, fetchFalso: Mock): Promise<void> {
  expect(await screen.findByText(mensagem)).toBeTruthy();
  expect(screen.getByLabelText(rotulo).getAttribute('aria-invalid')).toBe('true');
  expect(fetchFalso).not.toHaveBeenCalled();
}
