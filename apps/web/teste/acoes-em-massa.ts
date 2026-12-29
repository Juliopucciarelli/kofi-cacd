import { screen, within } from '@testing-library/react';
import type userEvent from '@testing-library/user-event';
import { idFalso } from './arvore-falsa';

type Usuario = ReturnType<typeof userEvent.setup>;

/** Marca as linhas pelos códigos e usa "Mover" ou "Excluir" da barra de ações em massa. */
export async function marcarEUsar(usuario: Usuario, codigos: readonly string[], acao: 'Mover' | 'Excluir'): Promise<void> {
  for (const codigo of codigos) await usuario.click(screen.getByRole('checkbox', { name: `Marcar ${codigo}` }));
  await usuario.click(within(screen.getByRole('toolbar', { name: 'Ações em massa' })).getByRole('button', { name: acao }));
}

/** No modal "Mover para outro subtópico", escolhe frente, item e subtópico pelos ids de `ARVORE_FALSA` e usa "Mover". */
export async function moverPara(usuario: Usuario, frente: number, item: number, subtopico: number): Promise<void> {
  const modal = screen.getByRole('dialog', { name: 'Mover para outro subtópico' });
  for (const [rotulo, n] of [['Frente', frente], ['Item', item], ['Subtópico', subtopico]] as const) {
    await usuario.selectOptions(within(modal).getByRole('combobox', { name: rotulo }), idFalso(n));
  }
  await usuario.click(within(modal).getByRole('button', { name: 'Mover' }));
}
