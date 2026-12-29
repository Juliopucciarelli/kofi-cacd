// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ARVORE_FALSA, idFalso as id } from '../../../../teste/arvore-falsa';
import { ModalMover } from './modal-mover';

afterEach(cleanup);

function abrir() {
  const aoMover = vi.fn<(subtopicoId: string) => Promise<void>>(async () => undefined);
  const aoMudar = vi.fn();
  render(<ModalMover aberto aoMudar={aoMudar} arvore={ARVORE_FALSA} aoMover={aoMover} />);
  const modal = screen.getByRole('dialog', { name: 'Mover para outro subtópico' });
  const campo = (rotulo: string) => within(modal).getByRole('combobox', { name: rotulo }) as HTMLSelectElement;
  const opcoes = (rotulo: string) => within(campo(rotulo)).getAllByRole('option').map((opcao) => opcao.textContent);
  return { modal, campo, opcoes, aoMover, aoMudar };
}

describe('modal "Mover para outro subtópico"', () => {
  it('ARVORE-46 "Frente", "Item" e "Subtópico" em cascata; trocar a frente limpa item e subtópico, e "Mover" envia o subtópico escolhido', async () => {
    const usuario = userEvent.setup();
    const { modal, campo, opcoes, aoMover, aoMudar } = abrir();
    expect([opcoes('Frente'), opcoes('Item'), opcoes('Subtópico')]).toEqual([['Escolha a frente', 'DI · Nome DI', 'HB · Nome HB'], ['Escolha o item'], ['Escolha o subtópico']]);

    await usuario.selectOptions(campo('Frente'), id(1));
    await usuario.selectOptions(campo('Item'), id(2));
    expect(opcoes('Subtópico')).toEqual(['Escolha o subtópico', 'DI-1.A · Nome DI-1.A', 'DI-1.B · Nome DI-1.B']);
    await usuario.selectOptions(campo('Subtópico'), id(4));

    await usuario.selectOptions(campo('Frente'), id(5));
    expect([campo('Item').value, campo('Subtópico').value, opcoes('Item')]).toEqual(['', '', ['Escolha o item', 'HB.1 · Nome HB.1']]);

    await usuario.selectOptions(campo('Item'), id(6));
    await usuario.selectOptions(campo('Subtópico'), id(7));
    await usuario.click(within(modal).getByRole('button', { name: 'Mover' }));

    expect(aoMover.mock.calls).toEqual([[id(7)]]);
    expect(aoMudar).toHaveBeenCalledWith(false);
  });

  it('ARVORE-46 sem subtópico escolhido, "Mover" não envia e pede "Escolha o subtópico."', async () => {
    const usuario = userEvent.setup();
    const { modal, aoMover } = abrir();

    await usuario.click(within(modal).getByRole('button', { name: 'Mover' }));

    expect(await within(modal).findByText('Escolha o subtópico.')).toBeTruthy();
    expect(aoMover).not.toHaveBeenCalled();
  });
});
