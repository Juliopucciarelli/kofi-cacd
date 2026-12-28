// @vitest-environment jsdom
import type { PrecosRes } from '@kofi/contracts';
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TelaPlanos } from './tela-planos';

vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }) }));

afterEach(cleanup);

const CACD = '01900000-0000-7000-8000-00000000a001';
const PRECOS: PrecosRes = {
  concurso: { id: CACD, nome: 'CACD' },
  planos: [
    { codigo: 'PASSAPORTE_INICIANTE', nome: 'Passaporte Iniciante Anual', precoCentavos: 107_880 },
    { codigo: 'PASSAPORTE_AVANCADO', nome: 'Passaporte Avançado Anual', precoCentavos: 126_000 },
  ],
  descontoPixPontosBase: 725,
};

describe('TelaPlanos', () => {
  it('PLANOS-01 mostra o concurso, os 2 Passaportes com o preço cheio gravado e o desconto do Pix', () => {
    render(<TelaPlanos concursos={[{ valor: CACD, rotulo: 'CACD' }]} precos={PRECOS} />);

    expect(screen.getByRole('heading', { level: 1, name: 'Planos e Vouchers' })).toBeTruthy();
    expect((screen.getByRole('combobox', { name: 'Concurso' }) as HTMLSelectElement).value).toBe(CACD);
    const iniciante = screen.getByRole('region', { name: 'Passaporte Iniciante Anual' });
    const avancado = screen.getByRole('region', { name: 'Passaporte Avançado Anual' });
    expect((within(iniciante).getByLabelText('Preço cheio') as HTMLInputElement).value).toBe('R$ 1.078,80');
    expect((within(avancado).getByLabelText('Preço cheio') as HTMLInputElement).value).toBe('R$ 1.260,00');
    expect((screen.getByLabelText('Desconto do Pix (%)') as HTMLInputElement).value).toBe('7,25 %');
    expect(screen.getAllByRole('region').map((regiao) => regiao.getAttribute('aria-label'))).toEqual(['Passaporte Iniciante Anual', 'Passaporte Avançado Anual']);
  });
});
