// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { envioFeito, responderFetch } from '../../../teste/fetch-falso';
import { ListaConcursos } from './lista-concursos';

const roteador = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => roteador }));

const CACD = { id: '01900000-0000-7000-8000-000000000001', nome: 'CACD — Concurso de Admissão à Carreira de Diplomata (IRBr)' };
const OAB = { id: '01900000-0000-7000-8000-000000000002', nome: 'Advocacia — OAB' };

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  roteador.replace.mockReset();
});

describe('lista de concursos de /concurso', () => {
  it('CHECKOUT-03 usar o botão de um concurso grava a escolha e leva a /inicio', async () => {
    const espiao = responderFetch({ concursoId: OAB.id });
    render(<ListaConcursos concursos={[OAB, CACD]} />);

    await userEvent.setup().click(screen.getByRole('button', { name: 'Advocacia — OAB' }));

    await waitFor(() => expect(roteador.replace).toHaveBeenCalledWith('/inicio'));
    expect(envioFeito(espiao)).toEqual(['/api/v1/concurso', 'POST', { concursoId: OAB.id }]);
  });

  it('CHECKOUT-03 quando a gravação é recusada, o aluno fica em /concurso', async () => {
    responderFetch({ erro: { codigo: 'entrada_invalida', mensagem: 'x' } }, 400);
    render(<ListaConcursos concursos={[CACD]} />);

    await userEvent.setup().click(screen.getByRole('button', { name: CACD.nome }));

    await waitFor(() => expect((screen.getByRole('button', { name: CACD.nome }) as HTMLButtonElement).disabled).toBe(false));
    expect(roteador.replace).not.toHaveBeenCalled();
  });

  it('CHECKOUT-05 sem concurso ativo mostra "Nenhum concurso disponível no momento." e nenhum botão', () => {
    render(<ListaConcursos concursos={[]} />);

    expect(screen.getByText('Nenhum concurso disponível no momento.').tagName).toBe('P');
    expect(screen.queryByRole('button')).toBeNull();
  });
});
